import React from 'react';
import { Modal, Text } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { PBottomSheet } from '../PBottomSheet';
import { POptionList } from '../POptionList';
import { PSelectField } from '../PSelectField';

const options = [
  { value: 'food', label: 'Alimentos', icon: 'apple' },
  { value: 'other', label: 'Otros', icon: 'shapes' },
] as const;

describe('PSelectField', () => {
  it('is one button named after the label and the value', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <PSelectField label="Categoría" value="Otros" onPress={onPress} />
    );

    fireEvent.press(getByRole('button', { name: 'Categoría, Otros' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('POptionList', () => {
  it('marks the chosen option and reports the one pressed', () => {
    const onSelect = jest.fn();
    const { getByRole } = render(
      <POptionList
        options={options}
        selectedValue="other"
        onSelect={onSelect}
      />
    );

    expect(
      getByRole('radio', { name: 'Otros' }).props.accessibilityState
    ).toEqual({ checked: true });
    fireEvent.press(getByRole('radio', { name: 'Alimentos' }));

    expect(onSelect).toHaveBeenCalledWith('food');
  });
});

describe('PBottomSheet', () => {
  it('shows nothing while closed', () => {
    const { queryByText } = render(
      <PBottomSheet
        isVisible={false}
        title="Envase"
        closeLabel="Cancelar"
        onClose={jest.fn()}
      >
        <Text>Botella</Text>
      </PBottomSheet>
    );

    expect(queryByText('Botella')).toBeNull();
  });

  it('closes from the Android back', () => {
    const onClose = jest.fn();
    const { UNSAFE_getByType } = render(
      <PBottomSheet
        isVisible
        title="Envase"
        closeLabel="Cancelar"
        onClose={onClose}
      >
        <Text>Botella</Text>
      </PBottomSheet>
    );

    fireEvent(UNSAFE_getByType(Modal), 'requestClose');

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('tells when it has left the screen', async () => {
    const onClosed = jest.fn();
    const sheet = (isVisible: boolean) => (
      <PBottomSheet
        isVisible={isVisible}
        title="Envase"
        closeLabel="Cancelar"
        onClose={jest.fn()}
        onClosed={onClosed}
      >
        <Text>Botella</Text>
      </PBottomSheet>
    );
    const { rerender } = render(sheet(true));
    expect(onClosed).not.toHaveBeenCalled();

    rerender(sheet(false));

    await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1));
  });

  it('closes from its link', () => {
    const onClose = jest.fn();
    const { getByText } = render(
      <PBottomSheet
        isVisible
        title="Envase"
        closeLabel="Cancelar"
        onClose={onClose}
      >
        <Text>Botella</Text>
      </PBottomSheet>
    );

    fireEvent.press(getByText('Cancelar'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
