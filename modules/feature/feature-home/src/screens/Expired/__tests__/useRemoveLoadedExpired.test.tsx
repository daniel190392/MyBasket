import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createElement } from 'react';

import { NOW, buildProduct } from '../../../domain/product/__tests__/fixtures';
import { ProductsProvider } from '../../../state/ProductsProvider';
import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { pinTodayTo } from '../../../testing/fixedToday';
import { repositoryError } from '../../../testing/renderProducts';
import { removeLoadedStrings, submitErrorStrings } from '../../strings';
import { useRemoveLoadedExpired } from '../useRemoveLoadedExpired';

import type { ReactNode } from 'react';

// The hook only needs "the screen is focused" from the navigation.
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});

pinTodayTo(NOW);

const PAGE_SIZE = 20;

const expiredProducts = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    buildProduct({
      id: `expired-${index}`,
      expirationDate: '2026-09-01',
    })
  );

const createRepository = (expiredCount: number) =>
  new InMemoryProductRepository({
    products: expiredProducts(expiredCount),
    delayMs: 0,
    pageSize: PAGE_SIZE,
  });

async function renderReady(repository: InMemoryProductRepository) {
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(ProductsProvider, { repository, children });
  const rendered = renderHook(() => useRemoveLoadedExpired(), { wrapper });
  await waitFor(() => expect(rendered.result.current.canStart).toBe(true));
  return rendered;
}

describe('removing the expired products on screen', () => {
  it('asks first with what is loaded, and says when there are more pages', async () => {
    const { result } = await renderReady(createRepository(30));

    act(() => result.current.ask());

    expect(result.current.phase).toMatchObject({
      step: 'confirming',
      hasMorePages: true,
    });
    expect(
      result.current.phase.step === 'confirming' &&
        result.current.phase.productIds
    ).toHaveLength(PAGE_SIZE);
  });

  it('removes nothing when the user cancels', async () => {
    const repository = createRepository(3);
    const remove = jest.spyOn(repository, 'remove');
    const { result } = await renderReady(repository);

    act(() => result.current.ask());
    act(() => result.current.cancel());

    expect(result.current.phase.step).toBe('idle');
    expect(remove).not.toHaveBeenCalled();
  });

  it('removes what was on screen and confirms with the count', async () => {
    const repository = createRepository(3);
    const { result } = await renderReady(repository);

    act(() => result.current.ask());
    await act(() => result.current.confirm());

    expect(result.current.phase.step).toBe('idle');
    expect(result.current.failure).toBeNull();
    expect(result.current.toast?.message).toBe(
      removeLoadedStrings.removed(3, false)
    );
    const left = await repository.list({
      scope: { kind: 'expired', today: '2026-10-15' },
    });
    expect(left.products).toHaveLength(0);
  });

  it('says there are more when the loaded ones were not all of them', async () => {
    const { result } = await renderReady(createRepository(30));

    act(() => result.current.ask());
    await act(() => result.current.confirm());

    expect(result.current.toast?.message).toBe(
      removeLoadedStrings.removed(PAGE_SIZE, true)
    );
  });

  it('reports how many were removed when it fails, and allows trying again', async () => {
    const repository = createRepository(3);
    repository.failNext('remove', repositoryError('offline'));
    const { result } = await renderReady(repository);

    act(() => result.current.ask());
    await act(() => result.current.confirm());

    expect(result.current.failure).toEqual({
      code: 'offline',
      removed: 0,
      total: 3,
    });
    expect(result.current.toast).toBeNull();
    await waitFor(() => expect(result.current.canStart).toBe(true));
  });

  it('is not available when nothing is loaded', async () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(ProductsProvider, {
        repository: createRepository(0),
        children,
      });
    const { result } = renderHook(() => useRemoveLoadedExpired(), { wrapper });

    expect(result.current.canStart).toBe(false);
    await waitFor(() => undefined);
    expect(result.current.canStart).toBe(false);
  });

  it('says the products are gone, with no dialog, when the server no longer has them', async () => {
    const repository = createRepository(3);
    repository.failNext('remove', repositoryError('not-found'));
    const { result } = await renderReady(repository);

    act(() => result.current.ask());
    await act(() => result.current.confirm() ?? Promise.resolve());

    expect(result.current.failure).toBeNull();
    expect(result.current.toast?.message).toBe(submitErrorStrings.notFound);
  });

  describe('after a failure', () => {
    it('retries over what is left, without asking again', async () => {
      const repository = createRepository(3);
      repository.failNext('remove', repositoryError('offline'));
      const { result } = await renderReady(repository);

      act(() => result.current.ask());
      await act(() => result.current.confirm() ?? Promise.resolve());

      expect(result.current.failure?.code).toBe('offline');
      expect(result.current.phase.step).toBe('idle');

      await act(() => result.current.retry() ?? Promise.resolve());

      expect(result.current.failure).toBeNull();
      expect(result.current.toast?.message).toBe(
        removeLoadedStrings.removed(3, false)
      );
    });

    it('closes the failure without removing anything', async () => {
      const repository = createRepository(3);
      repository.failNext('remove', repositoryError('offline'));
      const { result } = await renderReady(repository);

      act(() => result.current.ask());
      await act(() => result.current.confirm() ?? Promise.resolve());
      act(() => result.current.dismissFailure());

      expect(result.current.failure).toBeNull();
      expect(result.current.toast).toBeNull();
    });
  });
});
