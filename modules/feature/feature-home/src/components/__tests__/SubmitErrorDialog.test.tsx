import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import {
  SubmitErrorDialog,
  opensSubmitErrorDialog,
} from '../SubmitErrorDialog';

import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

function renderDialog(errorCode: ProductErrorCode | null) {
  const onRetryPress = jest.fn();
  const onCancelPress = jest.fn();
  const rendered = render(
    <SubmitErrorDialog
      errorCode={errorCode}
      detail="Lo que escribiste sigue aquí."
      onRetryPress={onRetryPress}
      onCancelPress={onCancelPress}
    />
  );
  return { ...rendered, onRetryPress, onCancelPress };
}

describe('SubmitErrorDialog', () => {
  it('shows the shared "Sin conexión" identity with the detail', () => {
    const { getByText } = renderDialog('offline');

    expect(getByText('Sin conexión')).toBeTruthy();
    expect(getByText('Revisa tu conexión a internet.')).toBeTruthy();
    expect(getByText('Lo que escribiste sigue aquí.')).toBeTruthy();
  });

  it('says "Algo ha fallado" for a server or unknown cause', () => {
    expect(renderDialog('server').getByText('Algo ha fallado')).toBeTruthy();
    expect(renderDialog('unknown').getByText('Algo ha fallado')).toBeTruthy();
  });

  it('retries and cancels only when the user chooses', () => {
    const { getByText, onRetryPress, onCancelPress } = renderDialog('offline');
    expect(onRetryPress).not.toHaveBeenCalled();

    fireEvent.press(getByText('Reintentar'));
    fireEvent.press(getByText('Cancelar'));

    expect(onRetryPress).toHaveBeenCalledTimes(1);
    expect(onCancelPress).toHaveBeenCalledTimes(1);
  });

  it('stays closed without a failure, for an expired session and for a missing product', () => {
    expect(renderDialog(null).queryByText('Reintentar')).toBeNull();
    expect(opensSubmitErrorDialog('unauthorized')).toBe(false);
    expect(opensSubmitErrorDialog('not-found')).toBe(false);
    expect(opensSubmitErrorDialog('conflict')).toBe(true);
  });
});
