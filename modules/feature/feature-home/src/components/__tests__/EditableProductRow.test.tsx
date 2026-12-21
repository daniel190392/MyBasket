import React from 'react';
import { render } from '@testing-library/react-native';

import { EditableProductRow } from '../EditableProductRow';

function renderRow() {
  return render(
    <EditableProductRow
      name="Pollo fresco"
      count={2}
      unitLabel="unidades"
      isCountChanged={false}
      isRemoved={false}
      removedQuantityLabel=""
      expiration={{ title: 'Caduca mañana' }}
      removedBadgeLabel="Se eliminará al guardar"
      undoRemovalLabel="Deshacer"
      decreaseAccessibilityLabel="Quitar una unidad de Pollo fresco"
      increaseAccessibilityLabel="Añadir una unidad de Pollo fresco"
      removeAccessibilityLabel="Eliminar Pollo fresco"
      onDecreasePress={() => {}}
      onIncreasePress={() => {}}
      onRemovalTogglePress={() => {}}
    />
  );
}

describe('EditableProductRow accessibility', () => {
  it('hides the decorative initial from the screen reader', () => {
    const { getByText } = renderRow();
    let node = getByText('P', { includeHiddenElements: true }).parent;

    while (node && node.props.importantForAccessibility === undefined) {
      node = node.parent;
    }

    expect(node?.props.importantForAccessibility).toBe('no-hide-descendants');
  });

  it('keeps the stepper and the trash as separate stops', () => {
    const { getByLabelText } = renderRow();

    expect(getByLabelText('Quitar una unidad de Pollo fresco')).toBeTruthy();
    expect(getByLabelText('Añadir una unidad de Pollo fresco')).toBeTruthy();
    expect(getByLabelText('Eliminar Pollo fresco')).toBeTruthy();
  });
});
