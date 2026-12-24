import React from 'react';
import { FlatList } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { NOW, buildProduct } from '../../../domain/product/__tests__/fixtures';
import { ProductsProvider } from '../../../state/ProductsProvider';
import { pinTodayTo } from '../../../testing/fixedToday';
import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { repositoryError } from '../../../testing/renderProducts';
import { FavoritesScreen } from '../FavoritesScreen';

import type { Favorite } from '../../../domain/product/favorite';

// The screen only needs "the screen is focused" from the navigation.
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});

pinTodayTo(NOW);

const MILK: Favorite = {
  barcode: '08410000000020',
  name: 'Leche',
  packaging: 'bottle',
  content: { size: 1, unit: 'l' },
  totalStock: 5,
  nearestExpiration: '2030-01-01',
  isExpired: false,
};
const RICE: Favorite = {
  barcode: '08410000000037',
  name: 'Arroz',
  totalStock: 0,
  isExpired: false,
};
const YOGURT: Favorite = {
  barcode: '08410000000013',
  name: 'Yogur',
  totalStock: 0,
  isExpired: true,
};

const createRepository = (favorites: Favorite[]) =>
  new InMemoryProductRepository({
    delayMs: 0,
    favorites,
    // The mock computes stock and expiry from the items, like the backend.
    products: [
      buildProduct({
        id: 'a',
        name: 'Leche fresca',
        barcode: MILK.barcode,
        quantity: { count: 5 },
        expirationDate: '2030-01-01',
      }),
      buildProduct({
        id: 'b',
        barcode: YOGURT.barcode,
        expirationDate: '2020-01-01',
      }),
    ],
  });

function renderScreen(repository: InMemoryProductRepository) {
  const onAddLot = jest.fn();
  const onViewPantryPress = jest.fn();
  const screen = render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ProductsProvider repository={repository}>
        <FavoritesScreen
          onAddLot={onAddLot}
          onViewPantryPress={onViewPantryPress}
        />
      </ProductsProvider>
    </SafeAreaProvider>
  );
  return { ...screen, onAddLot, onViewPantryPress };
}

const REMOVE_MILK = 'Quitar de favoritos, Leche';

describe('FavoritesScreen', () => {
  it('reads the whole state of each product', async () => {
    const screen = renderScreen(createRepository([YOGURT, RICE, MILK]));

    await waitFor(() => screen.getByText('Yogur'));

    expect(
      screen.getByLabelText(/^Yogur, caducado, favorito, Todo su stock caducó/)
    ).toBeTruthy();
    expect(screen.getByLabelText('Arroz, sin stock, favorito')).toBeTruthy();
    expect(
      screen.getByLabelText(/^Leche, Botella 1 l, 5 unidades, .*, favorito$/)
    ).toBeTruthy();
    expect(screen.getByText('Botella · 1 l · Stock: 5')).toBeTruthy();
    expect(
      screen.getByText('Todo su stock caducó. Los lotes están en Caducados.')
    ).toBeTruthy();
  });

  it('invites to the pantry when there are none', async () => {
    const screen = renderScreen(createRepository([]));
    await waitFor(() => screen.getByText('Aún no tienes favoritos'));

    fireEvent.press(screen.getByText('Ir a la Despensa'));

    expect(screen.onViewPantryPress).toHaveBeenCalled();
  });

  it('shows the failure and never the empty state', async () => {
    const repository = createRepository([MILK]);
    // The provider and the first focus both read.
    repository.failNext('listFavorites', repositoryError('offline'));
    repository.failNext('listFavorites', repositoryError('offline'));
    const screen = renderScreen(repository);

    await waitFor(() =>
      screen.getByText('Sin conexión. No se pudieron cargar tus favoritos.')
    );
    expect(screen.queryByText('Aún no tienes favoritos')).toBeNull();

    fireEvent.press(screen.getByText('Reintentar'));
    await waitFor(() => screen.getByLabelText(REMOVE_MILK));
  });

  it('takes a star off at once and puts it back with Deshacer', async () => {
    const screen = renderScreen(createRepository([MILK]));
    await waitFor(() => screen.getByLabelText(REMOVE_MILK));

    fireEvent.press(screen.getByLabelText(REMOVE_MILK));
    expect(screen.queryByLabelText(REMOVE_MILK)).toBeNull();

    fireEvent.press(screen.getByText('Deshacer'));
    await waitFor(() => screen.getByLabelText(REMOVE_MILK));
  });

  it('brings the row back when the removal fails', async () => {
    const repository = createRepository([MILK]);
    const screen = renderScreen(repository);
    await waitFor(() => screen.getByLabelText(REMOVE_MILK));
    repository.failNext('removeFavorite', repositoryError('server'));

    fireEvent.press(screen.getByLabelText(REMOVE_MILK));

    await waitFor(() =>
      screen.getByText(
        'El servidor no responde. No se pudo quitar el favorito.'
      )
    );
    expect(screen.getByLabelText(REMOVE_MILK)).toBeTruthy();
  });

  it('opens the form at once for a product without any item', async () => {
    const screen = renderScreen(createRepository([RICE]));
    await waitFor(() => screen.getByText('Arroz'));

    fireEvent.press(screen.getByLabelText('Arroz, sin stock, favorito'));

    expect(screen.onAddLot).toHaveBeenCalledWith(RICE);
  });

  it('lists the items of a product with stock', async () => {
    const screen = renderScreen(createRepository([MILK]));
    await waitFor(() => screen.getByLabelText(REMOVE_MILK));

    fireEvent.press(screen.getByLabelText(/^Leche, Botella/));

    await waitFor(() => screen.getByText('Añadir lote'));
    await waitFor(() => screen.getByText(/^\d+ /));
    expect(screen.onAddLot).not.toHaveBeenCalled();
  });

  it('does not claim there are none when a later read fails', async () => {
    const repository = createRepository([]);
    const screen = renderScreen(repository);
    await waitFor(() => screen.getByText('Aún no tienes favoritos'));
    repository.failNext('listFavorites', repositoryError('offline'));

    await act(async () => {
      screen.UNSAFE_getByType(FlatList).props.refreshControl.props.onRefresh();
    });

    expect(screen.queryByText('Aún no tienes favoritos')).toBeNull();
    expect(
      screen.getByText('Sin conexión. No se pudieron cargar tus favoritos.')
    ).toBeTruthy();
  });

  it('adds an item from the panel once it is gone', async () => {
    const screen = renderScreen(createRepository([MILK]));
    await waitFor(() => screen.getByLabelText(REMOVE_MILK));
    fireEvent.press(screen.getByLabelText(/^Leche, Botella/));
    await waitFor(() => screen.getByText('Añadir lote'));

    fireEvent.press(screen.getByText('Añadir lote'));

    await waitFor(() =>
      expect(screen.onAddLot).toHaveBeenCalledWith(
        expect.objectContaining({ barcode: MILK.barcode })
      )
    );
  });
});
