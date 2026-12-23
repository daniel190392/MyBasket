import React from 'react';
import { ActivityIndicator } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';

import { connectionErrorCopy } from '../connectionErrorCopy';
import { PConnectionError } from '../PConnectionError';

const { title, message, icon } = connectionErrorCopy;

describe('PConnectionError', () => {
  it('says the same thing as a notice and as a dialog', () => {
    const notice = render(
      <PConnectionError variant="notice" onRetryPress={jest.fn()} />
    );
    const dialog = render(
      <PConnectionError
        variant="dialog"
        isVisible
        onRetryPress={jest.fn()}
        onCancelPress={jest.fn()}
      />
    );

    expect(notice.getByText(title)).toBeTruthy();
    expect(dialog.getByText(title)).toBeTruthy();
    expect(notice.getByText(message)).toBeTruthy();
    expect(dialog.getByText(message)).toBeTruthy();
    expect(notice.UNSAFE_getByProps({ name: icon })).toBeTruthy();
    expect(dialog.UNSAFE_getByProps({ name: icon })).toBeTruthy();
  });

  it('adds the detail after the message in a notice and under it in a dialog', () => {
    const detail = 'No se pudo cargar tu despensa.';
    const notice = render(
      <PConnectionError
        variant="notice"
        detail={detail}
        onRetryPress={jest.fn()}
      />
    );
    const dialog = render(
      <PConnectionError
        variant="dialog"
        isVisible
        detail={detail}
        onRetryPress={jest.fn()}
        onCancelPress={jest.fn()}
      />
    );

    expect(notice.getByText(`${message} ${detail}`)).toBeTruthy();
    expect(dialog.getByText(detail)).toBeTruthy();
  });

  it('asks to retry from the notice', () => {
    const onRetryPress = jest.fn();
    const { getByText } = render(
      <PConnectionError variant="notice" onRetryPress={onRetryPress} />
    );

    fireEvent.press(getByText('Reintentar'));

    expect(onRetryPress).toHaveBeenCalledTimes(1);
  });

  it('shows the loading state in the notice while it retries', () => {
    const { UNSAFE_queryByType, queryByText } = render(
      <PConnectionError variant="notice" isRetrying onRetryPress={jest.fn()} />
    );

    expect(UNSAFE_queryByType(ActivityIndicator)).not.toBeNull();
    expect(queryByText('Reintentar')).toBeNull();
  });

  it('shows no loading state when it is not retrying', () => {
    const { UNSAFE_queryByType } = render(
      <PConnectionError variant="notice" onRetryPress={jest.fn()} />
    );

    expect(UNSAFE_queryByType(ActivityIndicator)).toBeNull();
  });

  it('offers retry and cancel in the dialog', () => {
    const onRetryPress = jest.fn();
    const onCancelPress = jest.fn();
    const { getByText } = render(
      <PConnectionError
        variant="dialog"
        isVisible
        onRetryPress={onRetryPress}
        onCancelPress={onCancelPress}
      />
    );

    fireEvent.press(getByText('Reintentar'));
    fireEvent.press(getByText('Cancelar'));

    expect(onRetryPress).toHaveBeenCalledTimes(1);
    expect(onCancelPress).toHaveBeenCalledTimes(1);
  });
});
