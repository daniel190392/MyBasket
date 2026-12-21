import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createElement } from 'react';

import { NOW, buildProduct } from '../../../domain/product/__tests__/fixtures';
import { ProductsProvider } from '../../../state/ProductsProvider';
import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { pinTodayTo } from '../../../testing/fixedToday';
import { repositoryError } from '../../../testing/renderProducts';
import { removeLoadedStrings } from '../../strings';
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

  describe('after the server fails', () => {
    beforeEach(() => jest.useFakeTimers({ now: NOW }));
    afterEach(() => jest.useRealTimers());

    it('stays off for a while and then comes back', async () => {
      const repository = createRepository(3);
      // The first try and its retries all fail.
      [1, 2, 3].forEach(() =>
        repository.failNext('remove', repositoryError('server'))
      );
      const { result } = await renderReady(repository);

      act(() => result.current.ask());
      await act(async () => {
        const confirming = result.current.confirm();
        // The retries wait 2 s and then 4 s.
        await jest.advanceTimersByTimeAsync(10000);
        await confirming;
      });

      expect(result.current.failure?.code).toBe('server');
      expect(result.current.isCoolingDown).toBe(true);
      expect(result.current.retryAfterSeconds).toBe(10);
      expect(result.current.canStart).toBe(false);

      // The retries took 6 s and the clock is at 10 s, so the wait started
      // 4 s ago and ends 6 s from now.
      await act(() => jest.advanceTimersByTimeAsync(5000));
      expect(result.current.isCoolingDown).toBe(true);

      await act(() => jest.advanceTimersByTimeAsync(1000));

      expect(result.current.isCoolingDown).toBe(false);
      expect(result.current.retryAfterSeconds).toBeNull();
      expect(result.current.failure?.code).toBe('server');
      expect(result.current.canStart).toBe(true);
    });
  });
});
