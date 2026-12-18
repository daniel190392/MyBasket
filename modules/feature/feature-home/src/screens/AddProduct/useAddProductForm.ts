import { useState } from 'react';

import {
  editExpirationDate,
  editFormValue,
  leaveFormField,
  validateProductForm,
} from '../../domain/actions/productForm';
import { productErrorCode } from '../../domain/repository/ProductRepositoryError';
import { useProducts } from '../../state/ProductsProvider';
import { addProductStrings } from '../strings';

import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';
import type {
  ProductFormField,
  ProductFormState,
  ProductFormValues,
} from '../../domain/actions/productForm';

const INITIAL_VALUES: ProductFormValues = {
  barcode: null,
  name: '',
  category: 'food',
  countText: '',
  packaging: null,
  contentSizeText: '',
  contentUnit: null,
  expirationText: '',
  expirationDate: null,
};

const INITIAL_STATE: ProductFormState = {
  values: INITIAL_VALUES,
  errors: {},
  editedFields: {},
};

export function useAddProductForm(onProductAdded: () => void) {
  const { addProduct, postNotice } = useProducts();
  const [{ values, errors }, setForm] = useState(INITIAL_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitErrorCode, setSubmitErrorCode] =
    useState<ProductErrorCode | null>(null);

  const setValue = <Field extends keyof ProductFormValues>(
    field: Field,
    value: ProductFormValues[Field]
  ) => setForm((current) => editFormValue(current, field, value));

  const setExpiration = (text: string, date: string | null) =>
    setForm((current) => editExpirationDate(current, text, date));

  const leaveField = (field: ProductFormField) =>
    setForm((current) => leaveFormField(current, field));

  const submit = async () => {
    const result = validateProductForm(values);
    setForm((current) => ({
      ...current,
      errors: result.isValid ? {} : result.errors,
    }));
    if (!result.isValid) return;

    setSubmitErrorCode(null);
    setIsSubmitting(true);
    try {
      const product = await addProduct(result.draft);
      // Only after the repository answered: a failure shows no confirmation.
      postNotice({
        message: addProductStrings.added,
        highlightProductId: product.id,
      });
      onProductAdded();
    } catch (error) {
      setSubmitErrorCode(productErrorCode(error));
      setIsSubmitting(false);
    }
  };

  return {
    values,
    errors,
    isSubmitting,
    submitErrorCode,
    setValue,
    setExpiration,
    leaveField,
    submit,
  };
}
