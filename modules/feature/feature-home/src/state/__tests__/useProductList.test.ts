import { act, waitFor } from '@testing-library/react-native';

import { NOW, buildProduct } from '../../domain/product/__tests__/fixtures';
import { InMemoryProductRepository } from '../../testing/InMemoryProductRepository';
import { pinTodayTo } from '../../testing/fixedToday';
import { renderProducts, repositoryError } from '../../testing/renderProducts';

pinTodayTo(NOW);

const products = [
  buildProduct({ id: 'a', name: 'Arroz', expirationDate: '2026-11-01' }),
  buildProduct({ id: 'b', name: 'Bebida', expirationDate: '2026-11-02' }),
  buildProduct({ id: 'c', name: 'Café', expirationDate: '2026-11-03' }),
];

const createRepository = (pageSize = 20) =>
  new InMemoryProductRepository({ products, delayMs: 0, pageSize });

const ids = (list: { id: string }[]) => list.map((product) => product.id);

async function renderReady(repository = createRepository()) {
  const rendered = renderProducts(repository);
  await waitFor(() => expect(rendered.result.current.status).toBe('ready'));
  return rendered;
}

describe('the product list state', () => {
  it('starts loading and then shows the first page', async () => {
    const { result } = renderProducts(createRepository());

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(ids(result.current.products)).toEqual(['a', 'b', 'c']);
  });

  it.each(['offline', 'unauthorized', 'server', 'unknown'])(
    'reports a failed first load as %s by its cause',
    async (code) => {
      const repository = createRepository();
      repository.failNext('list', repositoryError(code));

      const { result } = renderProducts(repository);

      await waitFor(() => expect(result.current.status).toBe('error'));
      expect(result.current.errorCode).toBe(code);
    }
  );

  it('reports an error without a known cause as unknown', async () => {
    const repository = createRepository();
    repository.failNext('list', repositoryError());

    const { result } = renderProducts(repository);

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.errorCode).toBe('unknown');
  });

  it('loads again on reload, which is how the retry works', async () => {
    const repository = createRepository();
    repository.failNext('list', repositoryError('offline'));
    const { result } = renderProducts(repository);
    await waitFor(() => expect(result.current.status).toBe('error'));

    act(() => result.current.reload());

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(ids(result.current.products)).toEqual(['a', 'b', 'c']);
  });

  it('marks the retry of a failed load while it runs', async () => {
    const repository = createRepository();
    repository.failNext('list', repositoryError('offline'));
    const { result } = renderProducts(repository);
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.isReloading).toBe(false);

    act(() => result.current.retryLoad());
    expect(result.current.isReloading).toBe(true);

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.isReloading).toBe(false);
  });

  it('does not mark a plain reload as a retry', async () => {
    const { result } = await renderReady();

    act(() => result.current.reload());

    expect(result.current.status).toBe('loading');
    expect(result.current.isReloading).toBe(false);
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('shows the failure again when a retry fails too', async () => {
    const repository = createRepository();
    repository.failNext('list', repositoryError('offline'));
    const { result } = renderProducts(repository);
    await waitFor(() => expect(result.current.status).toBe('error'));
    repository.failNext('list', repositoryError('server'));

    act(() => result.current.retryLoad());

    await waitFor(() => expect(result.current.errorCode).toBe('server'));
    expect(result.current.status).toBe('error');
    expect(result.current.isReloading).toBe(false);
  });

  it('drops the list and shows the error when a filter fails to load', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    repository.failNext('list', repositoryError('offline'));

    act(() => result.current.changeFilter({ category: 'dairy' }));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.filter.category).toBe('dairy');
    expect(result.current.errorCode).toBe('offline');
  });

  it('does not load again for an identical filter', async () => {
    const repository = createRepository();
    const list = jest.spyOn(repository, 'list');
    const { result } = await renderReady(repository);
    list.mockClear();

    act(() => result.current.changeFilter({ query: '' }));
    act(() => result.current.changeFilter({ category: null }));

    expect(list).not.toHaveBeenCalled();
    expect(result.current.status).toBe('ready');
  });

  it('starts again from the first page when the filter changes', async () => {
    const { result } = await renderReady(createRepository(2));

    act(() => result.current.changeFilter({ query: 'cafe' }));

    await waitFor(() => expect(ids(result.current.products)).toEqual(['c']));
    expect(result.current.filter.query).toBe('cafe');
  });

  it('discards the answer of an old filter that arrives late', async () => {
    const repository = createRepository();
    const lateAnswer = repository.holdNext('list');
    const { result } = renderProducts(repository);

    act(() => result.current.changeFilter({ query: 'cafe' }));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(ids(result.current.products)).toEqual(['c']);

    await act(async () => {
      lateAnswer.resolve();
    });

    expect(ids(result.current.products)).toEqual(['c']);
    expect(result.current.status).toBe('ready');
  });

  it('keeps the list on screen while it refreshes', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    const answer = repository.holdNext('list');

    let refreshing!: Promise<void>;
    act(() => {
      refreshing = result.current.refresh();
    });

    expect(result.current.isRefreshing).toBe(true);
    expect(result.current.status).toBe('ready');
    expect(ids(result.current.products)).toEqual(['a', 'b', 'c']);

    await act(async () => {
      answer.resolve();
      await refreshing;
    });
    expect(result.current.isRefreshing).toBe(false);
  });

  it('discards a refresh answer that a filter change has left behind', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    const lateAnswer = repository.holdNext('list');

    let refreshing!: Promise<void>;
    act(() => {
      refreshing = result.current.refresh();
    });
    act(() => result.current.changeFilter({ query: 'cafe' }));
    await waitFor(() => expect(ids(result.current.products)).toEqual(['c']));

    await act(async () => {
      lateAnswer.resolve();
      await refreshing;
    });

    expect(ids(result.current.products)).toEqual(['c']);
    expect(result.current.isRefreshing).toBe(false);
  });

  it('keeps the list and flags the failure when a refresh fails', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    repository.failNext('list', repositoryError('offline'));

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.refreshErrorCode).toBe('offline');
    expect(result.current.isRefreshing).toBe(false);
    expect(result.current.status).toBe('ready');
    expect(ids(result.current.products)).toEqual(['a', 'b', 'c']);
  });

  it('clears the refresh failure on the next refresh', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    repository.failNext('list', repositoryError('offline'));
    await act(async () => {
      await result.current.refresh();
    });

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.refreshErrorCode).toBeNull();
  });

  it('keeps the failure cause while the retry of a refresh runs', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    repository.failNext('list', repositoryError('offline'));
    await act(async () => {
      await result.current.refresh();
    });
    const answer = repository.holdNext('list');
    let retrying: Promise<void> = Promise.resolve();
    act(() => {
      retrying = result.current.refresh();
    });

    expect(result.current.isRefreshing).toBe(true);
    expect(result.current.refreshErrorCode).toBe('offline');
    await act(async () => {
      answer.resolve();
      await retrying;
    });
    expect(result.current.refreshErrorCode).toBeNull();
  });

  it('appends the next page on loadMore', async () => {
    const { result } = await renderReady(createRepository(2));
    expect(ids(result.current.products)).toEqual(['a', 'b']);

    await act(async () => {
      await result.current.loadMore();
    });

    expect(ids(result.current.products)).toEqual(['a', 'b', 'c']);
    expect(result.current.isLoadingMore).toBe(false);
  });

  it('says whether more pages remain', async () => {
    const { result } = await renderReady(createRepository(2));
    expect(result.current.hasMorePages).toBe(true);

    await act(async () => {
      await result.current.loadMore();
    });

    expect(result.current.hasMorePages).toBe(false);
  });

  it('does not repeat a product the next page returns again', async () => {
    const repository = createRepository(2);
    const { result } = await renderReady(repository);
    jest.spyOn(repository, 'list').mockResolvedValueOnce({
      products: [products[1]!, products[2]!],
      nextCursor: null,
    });

    await act(async () => {
      await result.current.loadMore();
    });

    expect(ids(result.current.products)).toEqual(['a', 'b', 'c']);
  });

  it('ignores loadMore when there is no next page', async () => {
    const repository = createRepository();
    const { result } = await renderReady(repository);
    const list = jest.spyOn(repository, 'list');

    await act(async () => {
      await result.current.loadMore();
    });

    expect(list).not.toHaveBeenCalled();
  });

  it('ignores loadMore while a page is already loading', async () => {
    const repository = createRepository(2);
    const { result } = await renderReady(repository);
    const list = jest.spyOn(repository, 'list');
    const answer = repository.holdNext('list');

    let loading!: Promise<void>;
    act(() => {
      loading = result.current.loadMore();
    });
    expect(result.current.isLoadingMore).toBe(true);

    await act(async () => {
      await result.current.loadMore();
    });
    expect(list).toHaveBeenCalledTimes(1);

    await act(async () => {
      answer.resolve();
      await loading;
    });
    expect(ids(result.current.products)).toEqual(['a', 'b', 'c']);
  });

  it('keeps the list and offers a retry when loadMore fails', async () => {
    const repository = createRepository(2);
    const { result } = await renderReady(repository);
    repository.failNext('list', repositoryError('offline'));

    await act(async () => {
      await result.current.loadMore();
    });

    expect(result.current.hasLoadMoreFailed).toBe(true);
    expect(result.current.loadMoreErrorCode).toBe('offline');
    expect(result.current.isLoadingMore).toBe(false);
    expect(ids(result.current.products)).toEqual(['a', 'b']);

    await act(async () => {
      await result.current.loadMore();
    });

    expect(result.current.hasLoadMoreFailed).toBe(false);
    expect(ids(result.current.products)).toEqual(['a', 'b', 'c']);
  });
});
