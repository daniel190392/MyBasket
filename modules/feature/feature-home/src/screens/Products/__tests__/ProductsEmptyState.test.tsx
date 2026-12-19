import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { ProductsEmptyState } from '../ProductsEmptyState';

const handlers = {
  onAddProductPress: jest.fn(),
  onViewExpiredPress: jest.fn(),
  onClearSearchPress: jest.fn(),
};

const renderState = (
  overrides: Partial<React.ComponentProps<typeof ProductsEmptyState>>
) =>
  render(
    <ProductsEmptyState
      searchedTerm=""
      isFilterActive={false}
      hasExpired={false}
      {...handlers}
      {...overrides}
    />
  );

describe('ProductsEmptyState', () => {
  it('says the pantry is empty when nothing is stored', () => {
    const { getByText, queryByText } = renderState({});

    expect(getByText('Tu despensa está vacía')).toBeTruthy();
    expect(queryByText('Ver caducados')).toBeNull();
  });

  it('never says the pantry is empty when only expired products exist', () => {
    const { getByText, queryByText } = renderState({ hasExpired: true });

    expect(queryByText('Tu despensa está vacía')).toBeNull();
    expect(getByText('No tienes productos vigentes')).toBeTruthy();
    fireEvent.press(getByText('Añadir producto'));
    expect(handlers.onAddProductPress).toHaveBeenCalled();
    fireEvent.press(getByText('Ver caducados'));
    expect(handlers.onViewExpiredPress).toHaveBeenCalled();
  });

  it('keeps the usual search text when nothing is expired', () => {
    const { getByText, queryByText } = renderState({
      isFilterActive: true,
      searchedTerm: 'leche',
    });

    expect(
      getByText('No hay productos que coincidan con «leche»')
    ).toBeTruthy();
    expect(queryByText('Ver caducados')).toBeNull();
    fireEvent.press(getByText('Borrar búsqueda'));
    expect(handlers.onClearSearchPress).toHaveBeenCalled();
  });

  it('says the expired are not searched here when a search finds none', () => {
    const { getByText } = renderState({
      isFilterActive: true,
      searchedTerm: 'leche',
      hasExpired: true,
    });

    expect(
      getByText('No hay productos vigentes que coincidan con «leche»')
    ).toBeTruthy();
    expect(
      getByText('Los productos caducados no se buscan aquí.')
    ).toBeTruthy();
    expect(getByText('Borrar búsqueda')).toBeTruthy();
    expect(getByText('Ver caducados')).toBeTruthy();
  });

  it('names the category when only a category has no current products', () => {
    const { getByText } = renderState({
      isFilterActive: true,
      hasExpired: true,
    });

    expect(
      getByText('No hay productos vigentes en esta categoría')
    ).toBeTruthy();
  });
});
