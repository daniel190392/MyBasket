import { act, waitFor } from '@testing-library/react-native';

import { NOW, buildProduct } from '../../domain/product/__tests__/fixtures';
import { InMemoryProductRepository } from '../../testing/InMemoryProductRepository';
import { pinTodayTo } from '../../testing/fixedToday';
import { renderProducts, repositoryError } from '../../testing/renderProducts';

import type { ProductDraft } from '../../domain/product/product';

pinTodayTo(NOW);

const products = [
  buildProduct({ id: 'old', name: 'Viejo', expirationDate: '2026-09-01' }),
  buildProduct({
    id: 'recent',
    name: 'Reciente',
    expirationDate: '2026-10-10',
  }),
  buildProduct({ id: 'today', name: 'Hoy', expirationDate: '2026-10-15' }),
  buildProduct({ id: 'fresh', name: 'Fresco', expirationDate: '2026-11-20' }),
];

const draft = (expirationDate: string): ProductDraft => ({
  name: 'Nuevo',
  category: 'food',
  quantity: { count: 1 },
  expirationDate,
});

const createRepository = (items = products) =>
  new InMemoryProductRepository({ products: items, delayMs: 0 });

const ids = (list: { id: string }[]) => list.map((product) => product.id);

async function renderReady(repository = createRepository()) {
  const rendered = renderProducts(repository);
  await waitFor(() => {
    expect(rendered.result.current.status).toBe('ready');
    expect(rendered.result.current.expired.status).toBe('ready');
  });
  return rendered;
}

describe('the expired products state', () => {
  it('keeps the expired out of the pantry and lists them latest first', async () => {
    const { result } = await renderReady();

    expect(ids(result.current.products)).toEqual(['today', 'fresh']);
    expect(ids(result.current.expired.products)).toEqual(['recent', 'old']);
  });

  it('shows the dot only when something is expired', async () => {
    const withExpired = await renderReady();
    expect(withExpired.result.current.hasExpired).toBe(true);

    const withoutExpired = await renderReady(
      createRepository([products[2]!, products[3]!])
    );
    expect(withoutExpired.result.current.hasExpired).toBe(false);
  });

  it('shows no dot when the expired list could not be loaded', async () => {
    const repository = createRepository();
    repository.failNext('list', repositoryError('offline'));
    repository.failNext('list', repositoryError('offline'));
    const { result } = renderProducts(repository);

    await waitFor(() => expect(result.current.expired.status).toBe('error'));

    expect(result.current.hasExpired).toBe(false);
  });

  it('refreshes the expired list after adding an expired product', async () => {
    const { result } = await renderReady(
      createRepository([products[2]!, products[3]!])
    );
    expect(result.current.hasExpired).toBe(false);

    await act(async () => {
      await result.current.addProduct(draft('2026-10-01'));
    });

    expect(ids(result.current.expired.products)).toEqual(['created-1']);
    expect(result.current.hasExpired).toBe(true);
  });

  it('does not touch the expired list when the product is not expired', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    const list = jest.spyOn(repository, 'list');

    await act(async () => {
      await result.current.addProduct(draft('2026-10-15'));
    });

    // Only the pantry was read again; today is not expired.
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('removes an expired product and drops the dot with the last one', async () => {
    const { result } = await renderReady();

    await act(async () => {
      await result.current.removeExpiredProduct('old');
    });
    expect(ids(result.current.expired.products)).toEqual(['recent']);

    await act(async () => {
      await result.current.removeExpiredProduct('recent');
    });
    expect(result.current.hasExpired).toBe(false);
  });

  it('reads the expired list again after removing one', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    const list = jest.spyOn(repository, 'list');

    await act(async () => {
      await result.current.removeExpiredProduct('old');
    });

    await waitFor(() =>
      expect(list).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: { kind: 'expired', today: '2026-10-15' },
        })
      )
    );
  });

  it('keeps the product when removing it fails', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    repository.failNext('remove', repositoryError('offline'));

    await act(async () => {
      await expect(result.current.removeExpiredProduct('old')).rejects.toEqual(
        expect.objectContaining({ code: 'offline' })
      );
    });

    expect(ids(result.current.expired.products)).toEqual(['recent', 'old']);
  });
});
