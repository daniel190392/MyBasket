import { buildProduct } from '../../product/__tests__/fixtures';
import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { repositoryError } from '../../../testing/renderProducts';
import {
  PAUSE_BETWEEN_CHUNKS_MS,
  REMOVAL_CHUNK_SIZE,
  RETRY_DELAYS_MS,
  chunkIds,
  removeInChunks,
} from '../removeInChunks';

const productIds = (count: number) =>
  Array.from({ length: count }, (_, index) => `product-${index}`);

function createRepository(count: number) {
  const repository = new InMemoryProductRepository({
    products: productIds(count).map((id) =>
      buildProduct({ id, expirationDate: '2026-01-01' })
    ),
    delayMs: 0,
  });
  return { repository, remove: jest.spyOn(repository, 'remove') };
}

const noWait = () => jest.fn().mockResolvedValue(undefined);

describe('chunkIds', () => {
  it('splits the ids in steps of the size the backend accepts', () => {
    const chunks = chunkIds(productIds(60));

    expect(chunks.map((chunk) => chunk.length)).toEqual([25, 25, 10]);
    expect(chunks.flat()).toEqual(productIds(60));
  });

  it('gives nothing for no ids and one step for a few', () => {
    expect(chunkIds([])).toEqual([]);
    expect(chunkIds(productIds(3))).toHaveLength(1);
  });
});

function notFound(missingIds?: string[]): Error {
  return Object.assign(repositoryError('not-found'), { missingIds });
}

describe('removeInChunks', () => {
  describe('with products already deleted on another device', () => {
    it('drops the missing ids, sends the rest and counts them all as removed', async () => {
      const { repository, remove } = createRepository(3);
      remove.mockRejectedValueOnce(notFound(['product-1']));
      const onProgress = jest.fn();

      await removeInChunks(repository, productIds(3), {
        onProgress,
        wait: noWait(),
      });

      expect(remove).toHaveBeenNthCalledWith(1, productIds(3));
      expect(remove).toHaveBeenNthCalledWith(2, ['product-0', 'product-2']);
      expect(onProgress).toHaveBeenLastCalledWith(3);
    });

    it('goes on with the next step when every id of a step is gone', async () => {
      const { repository, remove } = createRepository(30);
      remove.mockRejectedValueOnce(notFound(productIds(25)));
      const onProgress = jest.fn();

      await removeInChunks(repository, productIds(30), {
        onProgress,
        wait: noWait(),
      });

      expect(remove).toHaveBeenCalledTimes(2);
      expect(remove).toHaveBeenLastCalledWith(productIds(30).slice(25));
      expect(onProgress).toHaveBeenNthCalledWith(1, 25);
      expect(onProgress).toHaveBeenLastCalledWith(30);
    });

    it('fails as before when the not found names none of the ids', async () => {
      const { repository, remove } = createRepository(3);
      remove.mockRejectedValue(notFound());

      await expect(
        removeInChunks(repository, productIds(3), {
          onProgress: jest.fn(),
          wait: noWait(),
        })
      ).rejects.toMatchObject({ code: 'not-found' });
      expect(remove).toHaveBeenCalledTimes(1);
    });
  });

  it('removes up to 25 at a time and reports the total after each step', async () => {
    const { repository, remove } = createRepository(40);
    const onProgress = jest.fn();

    await removeInChunks(repository, productIds(40), {
      onProgress,
      wait: noWait(),
    });

    expect(remove.mock.calls.map(([ids]) => ids.length)).toEqual([
      REMOVAL_CHUNK_SIZE,
      15,
    ]);
    expect(onProgress.mock.calls).toEqual([[25], [40]]);
  });

  it('pauses between the steps, not before the first one', async () => {
    const { repository } = createRepository(60);
    const wait = noWait();

    await removeInChunks(repository, productIds(60), {
      onProgress: jest.fn(),
      wait,
    });

    expect(wait.mock.calls).toEqual([
      [PAUSE_BETWEEN_CHUNKS_MS],
      [PAUSE_BETWEEN_CHUNKS_MS],
    ]);
  });

  it('does nothing for an empty list', async () => {
    const { repository, remove } = createRepository(0);

    await removeInChunks(repository, [], {
      onProgress: jest.fn(),
      wait: noWait(),
    });

    expect(remove).not.toHaveBeenCalled();
  });

  it('tries a step again after a server failure and goes on', async () => {
    const { repository, remove } = createRepository(5);
    repository.failNext('remove', repositoryError('server'));
    const wait = noWait();
    const onProgress = jest.fn();

    await removeInChunks(repository, productIds(5), { onProgress, wait });

    expect(remove).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledWith(RETRY_DELAYS_MS[0]);
    expect(onProgress).toHaveBeenCalledWith(5);
  });

  it('gives up after the last retry and keeps what was removed before', async () => {
    const { repository, remove } = createRepository(30);
    // The first step goes through; the second one fails every time.
    remove.mockImplementationOnce(InMemoryProductRepository.prototype.remove);
    remove.mockRejectedValue(repositoryError('server'));
    const onProgress = jest.fn();

    await expect(
      removeInChunks(repository, productIds(30), {
        onProgress,
        wait: noWait(),
      })
    ).rejects.toMatchObject({ code: 'server' });

    expect(onProgress.mock.calls).toEqual([[25]]);
    // 1 for the first step, then the second one and its retries.
    expect(remove).toHaveBeenCalledTimes(2 + RETRY_DELAYS_MS.length);
  });

  it.each(['offline', 'unauthorized', 'unknown'])(
    'does not repeat a step that failed with %s',
    async (code) => {
      const { repository, remove } = createRepository(5);
      repository.failNext('remove', repositoryError(code));
      const wait = noWait();

      await expect(
        removeInChunks(repository, productIds(5), {
          onProgress: jest.fn(),
          wait,
        })
      ).rejects.toMatchObject({ code });

      expect(remove).toHaveBeenCalledTimes(1);
      expect(wait).not.toHaveBeenCalled();
    }
  );
});
