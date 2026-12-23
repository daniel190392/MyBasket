import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { ProductsProvider } from '../../../state/ProductsProvider';
import { ProductsScreen } from '../ProductsScreen';

function renderScreen() {
  return render(
    <ProductsProvider repository={new InMemoryProductRepository()}>
      <ProductsScreen
        onAddProductPress={() => {}}
        onEditProductsPress={() => {}}
        onViewExpiredPress={() => {}}
      />
    </ProductsProvider>
  );
}

// The screen only needs "the screen is focused" from the navigation.
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});

describe('ProductsScreen search field for screen readers', () => {
  it('names the search field without relying on the hint text', () => {
    const { getByLabelText } = renderScreen();

    expect(getByLabelText('Buscar producto')).toBeTruthy();
  });

  it('keeps the name once the user has typed', () => {
    const { getByLabelText } = renderScreen();

    fireEvent.changeText(getByLabelText('Buscar producto'), 'arroz');

    expect(getByLabelText('Buscar producto').props.value).toBe('arroz');
  });
});
