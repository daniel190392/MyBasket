import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { NOW, buildProduct } from '../../../domain/product/__tests__/fixtures';
import { ProductsProvider } from '../../../state/ProductsProvider';
import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { pinTodayTo } from '../../../testing/fixedToday';
import { repositoryError } from '../../../testing/renderProducts';
import { ProductsScreen } from '../ProductsScreen';

// The screen only needs "the screen is focused" from the navigation.
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});

pinTodayTo(NOW);

const MILK = '08410000000020';
const products = [
  buildProduct({ id: 'a', name: 'Leche', barcode: MILK }),
  buildProduct({ id: 'b', name: 'Leche', barcode: MILK }),
  buildProduct({ id: 'c', name: 'Pollo' }),
];

const createRepository = () =>
  new InMemoryProductRepository({ products, favorites: [], delayMs: 0 });

const renderScreen = (repository: InMemoryProductRepository) =>
  render(
    <ProductsProvider repository={repository}>
      <ProductsScreen
        onAddProductPress={() => {}}
        onEditProductsPress={() => {}}
        onViewExpiredPress={() => {}}
      />
    </ProductsProvider>
  );

const ADD = 'Marcar como favorito, Leche';
const REMOVE = 'Quitar de favoritos, Leche';

describe('ProductsScreen favorite stars', () => {
  it('changes every row of the same barcode, only those with one', async () => {
    const screen = renderScreen(createRepository());
    await waitFor(() => expect(screen.getAllByLabelText(ADD)).toHaveLength(2));

    fireEvent.press(screen.getAllByLabelText(ADD)[0]);

    await waitFor(() =>
      expect(screen.getAllByLabelText(REMOVE)).toHaveLength(2)
    );
    expect(screen.queryByLabelText('Marcar como favorito, Pollo')).toBeNull();
  });

  it('says why a star did not stay', async () => {
    const repository = createRepository();
    const screen = renderScreen(repository);
    await waitFor(() => expect(screen.getAllByLabelText(ADD)).toHaveLength(2));
    repository.failNext('addFavorite', repositoryError('offline'));

    fireEvent.press(screen.getAllByLabelText(ADD)[0]);

    await waitFor(() =>
      screen.getByText('Sin conexión. No se pudo marcar el favorito.')
    );
    expect(screen.getAllByLabelText(ADD)).toHaveLength(2);
  });

  it('reads the favorites again when the failed list is retried', async () => {
    const repository = createRepository();
    repository.failNext('list', repositoryError('offline'));
    repository.failNext('listFavorites', repositoryError('offline'));
    const screen = renderScreen(repository);
    await waitFor(() => screen.getByText('Reintentar'));

    fireEvent.press(screen.getByText('Reintentar'));

    await waitFor(() => expect(screen.getAllByLabelText(ADD)).toHaveLength(2));
  });
});
