import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ProductsProvider } from '../../../state/ProductsProvider';
import { fakeBarcodeScanner } from '../../../testing/FakeBarcodeScanner';
import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { repositoryError } from '../../../testing/renderProducts';
import { AddProductScreen } from '../AddProductScreen';

const WITHOUT_CODE =
  'Marcar como favorito, Escanea el código para poder marcarlo como favorito';
const WITH_CODE = 'Marcar como favorito, Se verá en Favoritos';

async function renderForm(favorites: { barcode: string; name: string }[] = []) {
  const repository = new InMemoryProductRepository({
    delayMs: 0,
    favorites,
  });
  const create = jest.spyOn(repository, 'create');
  const screen = render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <ProductsProvider repository={repository}>
        <AddProductScreen
          onProductAdded={() => {}}
          barcodeScanner={fakeBarcodeScanner}
        />
      </ProductsProvider>
    </SafeAreaProvider>
  );
  await waitFor(() => screen.getByLabelText(WITHOUT_CODE));
  return { ...screen, repository, create };
}

async function scanAndFill(screen: Awaited<ReturnType<typeof renderForm>>) {
  fireEvent.press(screen.getByText('Escanear código de barras'));
  fireEvent.press(screen.getByText('Simular lectura'));
  await waitFor(() => screen.getByLabelText(WITH_CODE));
  fireEvent.changeText(
    screen.getByLabelText('Nombre del producto, obligatorio'),
    'Arroz'
  );
  fireEvent.changeText(screen.getByLabelText('Cantidad, obligatorio'), '2');
  fireEvent.changeText(
    screen.getByLabelText('Fecha de caducidad, obligatorio, día, mes y año'),
    '01062030'
  );
}

describe('AddProductScreen favorite', () => {
  it('is off until there is a barcode', async () => {
    const screen = await renderForm();

    expect(
      screen.getByLabelText(WITHOUT_CODE).props.accessibilityState
    ).toMatchObject({ disabled: true, selected: false });
  });

  it('saves the product and the favorite in one call', async () => {
    const screen = await renderForm();
    await scanAndFill(screen);

    fireEvent.press(screen.getByLabelText(WITH_CODE));
    fireEvent.press(screen.getByText('Añadir a la despensa'));

    await waitFor(() => expect(screen.create).toHaveBeenCalledTimes(1));
    expect(screen.create.mock.calls[0][0].favorite).toBe(true);
  });

  it('saves the product without the favorite at the limit', async () => {
    const screen = await renderForm();
    await scanAndFill(screen);
    screen.repository.failNext('create', repositoryError('conflict'));

    fireEvent.press(screen.getByLabelText(WITH_CODE));
    fireEvent.press(screen.getByText('Añadir a la despensa'));

    await waitFor(() => expect(screen.create).toHaveBeenCalledTimes(2));
    expect(screen.create.mock.calls[1][0].favorite).toBeUndefined();
  });

  it('keeps the row off and says why with 50 favorites', async () => {
    const screen = await renderForm(
      Array.from({ length: 50 }, (_, index) => ({
        barcode: `0840000000${String(index).padStart(4, '0')}`,
        name: 'Kept',
      }))
    );
    await scanAndFill(screen);

    fireEvent.press(screen.getByLabelText(WITH_CODE));

    expect(
      screen.getByText(
        'Has llegado al límite de 50 favoritos. Quita alguno para marcar otro.'
      )
    ).toBeTruthy();
    expect(
      screen.getByLabelText(WITH_CODE).props.accessibilityState
    ).toMatchObject({ selected: false });
  });
});

describe('AddProductScreen for a product already known', () => {
  it('opens filled with its detail, already a favorite', async () => {
    const barcode = '08410000000020';
    const screen = render(
      <ProductsProvider
        repository={
          new InMemoryProductRepository({
            delayMs: 0,
            favorites: [{ barcode, name: 'Leche' }],
          })
        }
      >
        <AddProductScreen
          onProductAdded={() => {}}
          prefill={{ barcode, name: 'Leche', packaging: 'bottle' }}
        />
      </ProductsProvider>
    );

    await waitFor(() =>
      screen.getByLabelText('Marcar como favorito, Ya está en Favoritos')
    );
    expect(
      screen.getByLabelText('Nombre del producto, obligatorio').props.value
    ).toBe('Leche');
  });
});
