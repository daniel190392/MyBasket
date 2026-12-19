import { act, waitFor } from '@testing-library/react-native';

import {
  NOW,
  buildProduct,
} from '../../domain/product/__tests__/fixtures';
import { InMemoryProductRepository } from '../../testing/InMemoryProductRepository';
import { pinTodayTo } from '../../testing/fixedToday';
import {
  renderProducts,
  repositoryError,
} from '../../testing/renderProducts';

import type { ProductDraft } from '../../domain/product/product';

pinTodayTo(NOW);

const products = [
  buildProduct({
    id: 'a',
    name: 'Arroz',
    quantity: { count: 2 },
    expirationDate: '2026-11-01',
  }),
  buildProduct({
    id: 'b',
    name: 'Bebida',
    quantity: { count: 5 },
    expirationDate: '2026-11-02',
  }),
];

const draft: ProductDraft = {
  name: 'Zumo',
  category: 'drinks',
  quantity: { count: 1 },
  expirationDate: '2026-11-03',
};

const createRepository = () =>
  new InMemoryProductRepository({ products, delayMs: 0 });

async function renderReady(repository = createRepository()) {
  const rendered = renderProducts(repository);
  await waitFor(() => expect(rendered.result.current.status).toBe('ready'));
  return rendered;
}

const ids = (list: { id: string }[]) => list.map((product) => product.id);
const counts = (list: { quantity: { count: number } }[]) =>
  list.map((product) => product.quantity.count);

describe('addProduct', () => {
  it('creates the product and refreshes the list with it', async () => {
    const { result } = await renderReady();

    let created: { id: string } | undefined;
    await act(async () => {
      created = await result.current.addProduct(draft);
    });

    expect(created?.id).toBe('created-1');
    expect(ids(result.current.products)).toContain('created-1');
    expect(result.current.isRefreshing).toBe(false);
  });

  it('rejects and leaves the list as it was when the repository fails', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    repository.failNext('create', repositoryError('server'));

    await act(async () => {
      await expect(result.current.addProduct(draft)).rejects.toMatchObject({
        code: 'server',
      });
    });

    expect(ids(result.current.products)).toEqual(['a', 'b']);
  });
});

describe('updateQuantities', () => {
  it('changes the counts on the list once the repository saved them', async () => {
    const { result } = await renderReady();

    await act(async () => {
      await result.current.updateQuantities([{ productId: 'a', count: 7 }]);
    });

    expect(counts(result.current.products)).toEqual([7, 5]);
  });

  it('rejects and leaves the list as it was when the repository fails', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    repository.failNext('updateQuantities', repositoryError('offline'));

    await act(async () => {
      await expect(
        result.current.updateQuantities([{ productId: 'a', count: 7 }])
      ).rejects.toMatchObject({ code: 'offline' });
    });

    expect(counts(result.current.products)).toEqual([2, 5]);
  });
});

describe('removeProducts', () => {
  it('takes the products off the list once the repository removed them', async () => {
    const { result } = await renderReady();

    await act(async () => {
      await result.current.removeProducts(['a']);
    });

    expect(ids(result.current.products)).toEqual(['b']);
  });

  it('rejects and leaves the list as it was when the repository fails', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    repository.failNext('remove', repositoryError('offline'));

    await act(async () => {
      await expect(result.current.removeProducts(['a'])).rejects.toMatchObject(
        { code: 'offline' }
      );
    });

    expect(ids(result.current.products)).toEqual(['a', 'b']);
  });
});

describe('toggleFavorite', () => {
  const favoriteOf = (
    list: { id: string; isFavorite: boolean }[],
    id: string
  ) => list.find((product) => product.id === id)?.isFavorite;

  it('flips the star before the repository answers', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    const answer = repository.holdNext('setFavorite');

    act(() => result.current.toggleFavorite?.('a'));

    expect(favoriteOf(result.current.products, 'a')).toBe(true);

    await act(async () => {
      answer.resolve();
    });
    expect(favoriteOf(result.current.products, 'a')).toBe(true);
  });

  it('loads the list again when the repository rejects the change', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    repository.failNext('setFavorite', repositoryError('offline'));

    act(() => result.current.toggleFavorite?.('a'));

    await waitFor(() =>
      expect(favoriteOf(result.current.products, 'a')).toBe(false)
    );
  });

  it('is missing when the repository cannot store favorites', async () => {
    const repository = createRepository();
    const withoutFavorites = {
      list: repository.list.bind(repository),
      create: repository.create.bind(repository),
      updateQuantities: repository.updateQuantities.bind(repository),
      remove: repository.remove.bind(repository),
    };

    const { result } = await renderReady(
      withoutFavorites as unknown as InMemoryProductRepository
    );

    expect(result.current.toggleFavorite).toBeUndefined();
  });
});
