import React from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { colors } from 'ui-components';

import { EditableProductRow } from '../EditableProductRow';

type EditableProductRowProps = React.ComponentProps<typeof EditableProductRow>;

function row(overrides: Partial<EditableProductRowProps> = {}) {
  return (
    <EditableProductRow
      name="Pollo fresco"
      count={2}
      unitLabel="unidades"
      isCountChanged={false}
      changedCountAccessibilityLabel="2, modificado"
      isRemoved={false}
      removedQuantityLabel="2 unidades"
      expiration={{ title: 'Caduca mañana' }}
      removedBadgeLabel="Se eliminará al guardar"
      undoRemovalLabel="Deshacer"
      decreaseAccessibilityLabel="Quitar una unidad de Pollo fresco"
      increaseAccessibilityLabel="Añadir una unidad de Pollo fresco"
      removeAccessibilityLabel="Eliminar Pollo fresco"
      onDecreasePress={() => {}}
      onIncreasePress={() => {}}
      onRemovalTogglePress={() => {}}
      {...overrides}
    />
  );
}

const renderRow = (overrides: Partial<EditableProductRowProps> = {}) =>
  render(row(overrides));

describe('EditableProductRow accessibility', () => {
  it('has no initial tile: the row is compact', () => {
    const { queryByText } = renderRow();

    expect(queryByText('P', { includeHiddenElements: true })).toBeNull();
  });

  it('says the count was changed', () => {
    const { getByLabelText } = renderRow({ isCountChanged: true });

    expect(getByLabelText('2, modificado')).toBeTruthy();
  });

  it('shows a bar only on a row with a changed count', () => {
    const plain = renderRow();
    const changed = renderRow({ isCountChanged: true });

    expect(plain.toJSON()).not.toEqual(changed.toJSON());
  });

  it('keeps the stepper and the trash as separate stops', () => {
    const { getByLabelText } = renderRow();

    expect(getByLabelText('Quitar una unidad de Pollo fresco')).toBeTruthy();
    expect(getByLabelText('Añadir una unidad de Pollo fresco')).toBeTruthy();
    expect(getByLabelText('Eliminar Pollo fresco')).toBeTruthy();
  });

  it('announces the removal when the row is marked', () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const { rerender } = renderRow();
    expect(announce).not.toHaveBeenCalled();

    rerender(row({ isRemoved: true }));

    expect(announce).toHaveBeenCalledWith('Se eliminará al guardar. Deshacer');
  });

  it('swaps the stepper and the trash for the undo link when removed', () => {
    const { getByText, queryByLabelText } = renderRow({ isRemoved: true });

    expect(getByText('Deshacer')).toBeTruthy();
    expect(queryByLabelText('Eliminar Pollo fresco')).toBeNull();
    expect(queryByLabelText('Quitar una unidad de Pollo fresco')).toBeNull();
  });

  it('draws the trash in red and the stepper buttons as usual', () => {
    const { getByLabelText } = renderRow();
    const background = (label: string) =>
      (
        StyleSheet.flatten(getByLabelText(label).props.style) as {
          backgroundColor: string;
        }
      ).backgroundColor;

    expect(background('Eliminar Pollo fresco')).toBe(colors.dangerSurface);
    expect(background('Añadir una unidad de Pollo fresco')).toBe(
      colors.softHighlight
    );
  });
});
