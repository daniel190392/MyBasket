import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { ProductRow, productRowAccessibilityLabel } from '../ProductRow';

const EXPIRATION = { title: 'Caduca mañana', variant: 'warning' as const };

describe('productRowAccessibilityLabel', () => {
  it('reads name, quantity and expiry as one sentence', () => {
    expect(
      productRowAccessibilityLabel('Pollo fresco', '1 unidad', 'Caduca mañana')
    ).toBe('Pollo fresco, 1 unidad, Caduca mañana');
  });

  it('turns the middle dot of the quantity into a comma', () => {
    expect(
      productRowAccessibilityLabel(
        'Aceite de oliva',
        '1 botella · 1 l',
        'Caduca en 2 meses'
      )
    ).toBe('Aceite de oliva, 1 botella, 1 l, Caduca en 2 meses');
  });
});

describe('ProductRow accessibility', () => {
  it('announces the product in a single stop', () => {
    const { getByLabelText, queryByLabelText } = render(
      <ProductRow
        name="Pollo fresco"
        quantityLabel="1 unidad"
        expiration={EXPIRATION}
      />
    );

    const stop = getByLabelText('Pollo fresco, 1 unidad, Caduca mañana');

    expect(stop.props.accessible).toBe(true);
    expect(queryByLabelText('P')).toBeNull();
  });

  it('keeps the star and the trash reachable on their own', () => {
    const onFavorite = jest.fn();
    const onRemove = jest.fn();
    const { getByLabelText } = render(
      <ProductRow
        name="Pollo fresco"
        quantityLabel="1 unidad"
        expiration={EXPIRATION}
        favorite={{
          isFavorite: false,
          accessibilityLabel: 'Marcar Pollo fresco como favorito',
          onPress: onFavorite,
        }}
        removal={{
          accessibilityLabel: 'Eliminar Pollo fresco',
          onPress: onRemove,
        }}
      />
    );

    fireEvent.press(getByLabelText('Marcar Pollo fresco como favorito'));
    fireEvent.press(getByLabelText('Eliminar Pollo fresco'));

    expect(onFavorite).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
