import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { ListError } from '../ListError';

const renderError = (
  props: Partial<React.ComponentProps<typeof ListError>> = {}
) => {
  const onRetryPress = jest.fn();
  const rendered = render(
    <ListError
      code="offline"
      hasProducts={false}
      isRetrying={false}
      onRetryPress={onRetryPress}
      {...props}
    />
  );
  return { ...rendered, onRetryPress };
};

describe('ListError without products', () => {
  it('shows the shared "Sin conexión" notice when there is no connection', () => {
    const { getByText } = renderError({ code: 'offline' });

    expect(getByText('Sin conexión')).toBeTruthy();
    expect(getByText('Revisa tu conexión a internet.')).toBeTruthy();
  });

  it.each(['server', 'unknown', 'conflict', 'not-found'] as const)(
    'says "Algo ha fallado" for %s, not that the internet is down',
    (code) => {
      const { getByText, queryByText } = renderError({ code });

      expect(getByText('Algo ha fallado')).toBeTruthy();
      expect(queryByText('Sin conexión')).toBeNull();
    }
  );

  it('offers a retry that calls back', () => {
    const { getByText, onRetryPress } = renderError({ code: 'server' });

    fireEvent.press(getByText('Reintentar'));

    expect(onRetryPress).toHaveBeenCalledTimes(1);
  });
});

describe('ListError over products', () => {
  it('warns with the shared connection text and keeps the retry', () => {
    const { getByText, onRetryPress } = renderError({
      code: 'offline',
      hasProducts: true,
    });

    expect(
      getByText('Sin conexión. Revisa tu conexión a internet.')
    ).toBeTruthy();
    fireEvent.press(getByText('Reintentar'));
    expect(onRetryPress).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'server',
      'El servidor no responde. Mostrando los últimos datos cargados.',
    ],
    ['unknown', 'No se pudo actualizar. Mostrando los últimos datos cargados.'],
  ] as const)('says %s without blaming the connection', (code, message) => {
    const { getByText } = renderError({ code, hasProducts: true });

    expect(getByText(message)).toBeTruthy();
  });
});

describe('ListError when the session is not valid', () => {
  it.each([false, true])('has no retry (with products: %s)', (hasProducts) => {
    const { queryByText, getByText } = renderError({
      code: 'unauthorized',
      hasProducts,
    });

    expect(
      getByText('Tu sesión ya no es válida. Cierra sesión y vuelve a entrar.')
    ).toBeTruthy();
    expect(queryByText('Reintentar')).toBeNull();
  });
});
