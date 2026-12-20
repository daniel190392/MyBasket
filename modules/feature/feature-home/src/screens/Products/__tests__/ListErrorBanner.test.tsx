import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { ListErrorBanner } from '../ListErrorBanner';

const renderBanner = (
  props: Partial<React.ComponentProps<typeof ListErrorBanner>> = {}
) => {
  const onRetryPress = jest.fn();
  const rendered = render(
    <ListErrorBanner
      code="offline"
      hasProducts={false}
      isRetrying={false}
      onRetryPress={onRetryPress}
      {...props}
    />
  );
  return { ...rendered, onRetryPress };
};

describe('ListErrorBanner', () => {
  it.each([
    ['offline', false, 'Sin conexión. No se pudieron cargar tus productos.'],
    ['offline', true, 'Sin conexión. Mostrando los últimos datos cargados.'],
    [
      'server',
      false,
      'El servidor no responde. Inténtalo de nuevo en unos minutos.',
    ],
    [
      'server',
      true,
      'El servidor no responde. Mostrando los últimos datos cargados.',
    ],
    ['unknown', false, 'No se pudieron cargar tus productos.'],
    [
      'unknown',
      true,
      'No se pudo actualizar. Mostrando los últimos datos cargados.',
    ],
  ] as const)('says %s with products %s', (code, hasProducts, message) => {
    const { getByText } = renderBanner({ code, hasProducts });

    expect(getByText(message)).toBeTruthy();
  });

  it('offers a retry that calls back', () => {
    const { getByText, onRetryPress } = renderBanner();

    fireEvent.press(getByText('Reintentar'));

    expect(onRetryPress).toHaveBeenCalledTimes(1);
  });

  it('has no retry when the session is not valid', () => {
    const { queryByText, getByText } = renderBanner({
      code: 'unauthorized',
      hasProducts: true,
    });

    expect(
      getByText('Tu sesión ya no es válida. Cierra sesión y vuelve a entrar.')
    ).toBeTruthy();
    expect(queryByText('Reintentar')).toBeNull();
  });
});
