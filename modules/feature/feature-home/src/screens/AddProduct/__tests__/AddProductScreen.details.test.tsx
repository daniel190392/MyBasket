import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { ProductsProvider } from '../../../state/ProductsProvider';
import { AddProductScreen } from '../AddProductScreen';

function renderForm() {
  const repository = new InMemoryProductRepository();
  const create = jest.spyOn(repository, 'create');
  const screen = render(
    <ProductsProvider repository={repository}>
      <AddProductScreen onProductAdded={() => {}} />
    </ProductsProvider>
  );
  return { ...screen, create };
}

function fillRequired(screen: ReturnType<typeof renderForm>) {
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

describe('AddProductScreen category and details', () => {
  it('saves with only the required fields, as "other"', async () => {
    const screen = renderForm();
    fillRequired(screen);

    fireEvent.press(screen.getByText('Añadir a la despensa'));

    await waitFor(() => expect(screen.create).toHaveBeenCalled());
    const draft = screen.create.mock.calls[0][0];
    expect(draft.category).toBe('other');
    expect(draft.quantity).toEqual({ count: 2 });
  });

  it('saves the choices made in the panels', async () => {
    const screen = renderForm();
    fillRequired(screen);

    fireEvent.press(screen.getByLabelText('Categoría, obligatorio, Otros'));
    fireEvent.press(screen.getByRole('radio', { name: 'Bebidas' }));
    fireEvent.press(screen.getByLabelText('Envase, sin añadir'));
    fireEvent.press(screen.getByRole('radio', { name: 'Botella' }));
    fireEvent.press(screen.getByLabelText('Contenido, sin añadir'));
    fireEvent.changeText(screen.getByLabelText('Cantidad'), '1,5');
    fireEvent.press(screen.getByText('l'));
    fireEvent.press(screen.getByText('Listo'));

    expect(screen.getByLabelText('Envase, Botella')).toBeTruthy();
    expect(screen.getByLabelText('Contenido, 1,5 l')).toBeTruthy();
    fireEvent.press(screen.getByText('Añadir a la despensa'));

    await waitFor(() => expect(screen.create).toHaveBeenCalled());
    const draft = screen.create.mock.calls[0][0];
    expect(draft.category).toBe('drinks');
    expect(draft.quantity).toEqual({
      count: 2,
      packaging: 'bottle',
      content: { size: 1.5, unit: 'l' },
    });
  });

  it('keeps the content panel open while the content is incomplete', () => {
    const screen = renderForm();

    fireEvent.press(screen.getByLabelText('Contenido, sin añadir'));
    fireEvent.changeText(screen.getByLabelText('Cantidad'), '1');
    fireEvent.press(screen.getByText('Listo'));

    expect(
      screen.getByText('Indica el contenido y su unidad, o deja ambos vacíos')
    ).toBeTruthy();
    expect(screen.getByLabelText('Contenido, sin añadir')).toBeTruthy();
  });

  it('changes nothing when a panel is cancelled', () => {
    const screen = renderForm();

    fireEvent.press(screen.getByLabelText('Contenido, sin añadir'));
    fireEvent.changeText(screen.getByLabelText('Cantidad'), '1');
    fireEvent.press(screen.getByText('g'));
    fireEvent.press(screen.getByText('Cancelar'));

    expect(screen.getByLabelText('Contenido, sin añadir')).toBeTruthy();
  });

  it('removes a chosen packaging', () => {
    const screen = renderForm();

    fireEvent.press(screen.getByLabelText('Envase, sin añadir'));
    fireEvent.press(screen.getByRole('radio', { name: 'Lata' }));
    fireEvent.press(screen.getByLabelText('Envase, Lata'));
    fireEvent.press(screen.getByText('Quitar'));

    expect(screen.getByLabelText('Envase, sin añadir')).toBeTruthy();
  });
});
