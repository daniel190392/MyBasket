import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { LoadMoreFooter } from '../LoadMoreFooter';

import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

function renderFooter(errorCode: ProductErrorCode | null, isLoading = false) {
  const onRetryPress = jest.fn();
  const rendered = render(
    <LoadMoreFooter
      isLoading={isLoading}
      errorCode={errorCode}
      onRetryPress={onRetryPress}
    />
  );
  return { ...rendered, onRetryPress };
}

describe('LoadMoreFooter', () => {
  it('uses the shared connection text when there is no connection', () => {
    const { getByText } = renderFooter('offline');

    expect(
      getByText('Sin conexión. No se pudieron cargar más productos.')
    ).toBeTruthy();
  });

  it('does not blame the connection for another failure', () => {
    const { getByText } = renderFooter('server');

    expect(getByText('No se pudieron cargar más productos.')).toBeTruthy();
  });

  it('retries on demand', () => {
    const { getByText, onRetryPress } = renderFooter('offline');

    fireEvent.press(getByText('Reintentar'));

    expect(onRetryPress).toHaveBeenCalledTimes(1);
  });

  it('shows nothing without a failure or a load', () => {
    expect(renderFooter(null).toJSON()).toBeNull();
  });
});
