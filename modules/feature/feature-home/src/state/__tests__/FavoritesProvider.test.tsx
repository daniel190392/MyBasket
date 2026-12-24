import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { InMemoryProductRepository } from '../../testing/InMemoryProductRepository';
import { repositoryError } from '../../testing/renderProducts';
import { FavoritesProvider, useFavorites } from '../FavoritesProvider';

import type { ReactNode } from 'react';

const RICE = { barcode: '08410000000099', name: 'Arroz' };

async function renderFavorites(
  repository = new InMemoryProductRepository({ delayMs: 0, favorites: [] })
) {
  const rendered = renderHook(() => useFavorites(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <FavoritesProvider repository={repository}>{children}</FavoritesProvider>
    ),
  });
  await waitFor(() => expect(rendered.result.current.isLoaded).toBe(true));
  return { ...rendered, repository };
}

describe('FavoritesProvider', () => {
  it('shows the change before the repository answers', async () => {
    const { result, repository } = await renderFavorites();
    const answer = repository.holdNext('addFavorite');

    act(() => result.current.toggle(RICE));
    expect(result.current.isFavorite(RICE.barcode)).toBe(true);

    await act(async () => answer.resolve());
    expect(result.current.isFavorite(RICE.barcode)).toBe(true);
  });

  it('undoes a change that was not saved and says why', async () => {
    const { result, repository } = await renderFavorites();
    repository.failNext('addFavorite', repositoryError('offline'));

    await act(async () => result.current.toggle(RICE));

    await waitFor(() =>
      expect(result.current.notice).toEqual({
        kind: 'failed',
        action: 'add',
        code: 'offline',
      })
    );
    expect(result.current.isFavorite(RICE.barcode)).toBe(false);
  });

  it('tells the limit apart', async () => {
    const { result, repository } = await renderFavorites();
    repository.failNext('addFavorite', repositoryError('conflict'));

    await act(async () => result.current.toggle(RICE));

    await waitFor(() =>
      expect(result.current.notice).toEqual({ kind: 'limit' })
    );
  });

  it('keeps the last tap when a star is tapped twice in a row', async () => {
    const { result, repository } = await renderFavorites();
    const first = repository.holdNext('addFavorite');

    act(() => result.current.toggle(RICE));
    act(() => result.current.toggle(RICE));
    expect(result.current.isFavorite(RICE.barcode)).toBe(false);
    await act(async () => first.resolve());

    await waitFor(async () =>
      expect(await repository.favorites.list('2026-01-01')).toEqual([])
    );
    expect(result.current.isFavorite(RICE.barcode)).toBe(false);
  });

  it('stays quiet about a failed tap that a later one undid', async () => {
    const { result, repository } = await renderFavorites();
    const first = repository.holdNext('addFavorite');

    act(() => result.current.toggle(RICE));
    act(() => result.current.toggle(RICE));
    await act(async () => first.reject(repositoryError('offline')));

    expect(result.current.notice).toBeNull();
    expect(result.current.isFavorite(RICE.barcode)).toBe(false);
  });

  it('brings the star back when the removal is not saved', async () => {
    const { result, repository } = await renderFavorites(
      new InMemoryProductRepository({ delayMs: 0, favorites: [RICE] })
    );
    repository.failNext('removeFavorite', repositoryError('server'));

    await act(async () => result.current.toggle(RICE));

    await waitFor(() =>
      expect(result.current.notice).toMatchObject({ action: 'remove' })
    );
    expect(result.current.isFavorite(RICE.barcode)).toBe(true);
  });

  it('ignores a read that answers after a newer one', async () => {
    const repository = new InMemoryProductRepository({
      delayMs: 0,
      favorites: [],
    });
    const kept = { ...RICE, totalStock: 1, isExpired: false };
    const list = jest.spyOn(repository.favorites, 'list');
    const { result } = await renderFavorites(repository);
    let answerOld = (_: (typeof kept)[]) => {};
    list
      .mockImplementationOnce(
        () => new Promise((resolve) => (answerOld = resolve))
      )
      .mockResolvedValueOnce([kept]);

    await act(async () => {
      const old = result.current.refresh();
      await result.current.refresh();
      answerOld([]);
      await old;
    });

    expect(result.current.items).toEqual([kept]);
  });
});
