import React from 'react';
import { render } from '@testing-library/react-native';

import { InMemoryProductRepository } from '../../../testing/InMemoryProductRepository';
import { ProductsProvider } from '../../../state/ProductsProvider';
import { AddProductScreen } from '../AddProductScreen';

function renderForm() {
  return render(
    <ProductsProvider repository={new InMemoryProductRepository()}>
      <AddProductScreen onProductAdded={() => {}} />
    </ProductsProvider>
  );
}

describe('AddProductScreen field labels for screen readers', () => {
  it('names the name field and says it is required', () => {
    const { getByLabelText } = renderForm();

    expect(getByLabelText('Nombre del producto, obligatorio')).toBeTruthy();
  });

  it('names the quantity field and says it is required', () => {
    const { getByLabelText } = renderForm();

    expect(getByLabelText('Cantidad, obligatorio')).toBeTruthy();
  });

  it('names the category field with its value and says it is required', () => {
    const { getByLabelText } = renderForm();

    expect(getByLabelText('Categoría, obligatorio, Otros')).toBeTruthy();
  });

  it('names each empty detail row', () => {
    const { getByLabelText } = renderForm();

    expect(getByLabelText('Envase, sin añadir')).toBeTruthy();
    expect(getByLabelText('Contenido, sin añadir')).toBeTruthy();
  });

  it('does not read an asterisk in any field name', () => {
    const { queryByLabelText } = renderForm();

    expect(queryByLabelText(/\*/)).toBeNull();
  });

  it('hides the visible label so the screen reader does not read it twice', () => {
    const { getByText } = renderForm();

    expect(
      getByText('Nombre del producto *').props.importantForAccessibility
    ).toBe('no');
  });

  it('keeps the date field label as it was', () => {
    const { getByLabelText } = renderForm();

    expect(
      getByLabelText('Fecha de caducidad, obligatorio, día, mes y año')
    ).toBeTruthy();
  });
});
