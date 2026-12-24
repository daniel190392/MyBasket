import { useState } from 'react';

import {
  editExpirationDate,
  editFormValue,
  leaveFormField,
  validateProductForm,
} from '../../domain/actions/productForm';
import { expirationStatus } from '../../domain/product/expiration';
import { productErrorCode } from '../../domain/repository/ProductRepositoryError';
import { useFavorites } from '../../state/FavoritesProvider';
import { useProducts } from '../../state/ProductsProvider';
import { addProductStrings, expiredStrings } from '../strings';

import type { FavoriteDetail } from '../../domain/product/favorite';
import type { ProductDraft } from '../../domain/product/product';
import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';
import type {
  ProductFormErrors,
  ProductFormField,
  ProductFormState,
  ProductFormValues,
} from '../../domain/actions/productForm';

const INITIAL_VALUES: ProductFormValues = {
  barcode: null,
  name: '',
  category: 'other',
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

// The form for another item of a product already known.
function initialState(prefill?: FavoriteDetail): ProductFormState {
  if (!prefill) return INITIAL_STATE;
  const { barcode, name, category, packaging, content } = prefill;
  return {
    ...INITIAL_STATE,
    values: {
      ...INITIAL_VALUES,
      barcode,
      name,
      category: category ?? INITIAL_VALUES.category,
      packaging: packaging ?? null,
      contentSizeText: content ? String(content.size) : '',
      contentUnit: content?.unit ?? null,
    },
  };
}

export function useAddProductForm(
  onProductAdded: () => void,
  onInvalid: (errors: ProductFormErrors) => void,
  prefill?: FavoriteDetail
) {
  const { addProduct, postNotice } = useProducts();
  const { remember, showLimit } = useFavorites();
  // The code the star was turned on for: another code starts with it off.
  const [favoriteBarcode, setFavoriteBarcode] = useState<string | null>(null);
  const [{ values, errors }, setForm] = useState(() => initialState(prefill));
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

  const isFavoriteChosen =
    values.barcode !== null && favoriteBarcode === values.barcode;

  const toggleFavorite = () =>
    setFavoriteBarcode(isFavoriteChosen ? null : values.barcode);

  // The favorite is secondary: at the limit the product is saved without it.
  const save = async (draft: ProductDraft) => {
    if (!isFavoriteChosen) return addProduct(draft);
    try {
      const product = await addProduct({ ...draft, favorite: true });
      if (product.barcode) remember(product.barcode);
      return product;
    } catch (error) {
      if (productErrorCode(error) !== 'conflict') throw error;
      const product = await addProduct(draft);
      showLimit();
      return product;
    }
  };

  const dismissSubmitError = () => setSubmitErrorCode(null);

  const submit = async () => {
    const result = validateProductForm(values);
    setForm((current) => ({
      ...current,
      errors: result.isValid ? {} : result.errors,
    }));
    if (!result.isValid) {
      onInvalid(result.errors);
      return;
    }

    setSubmitErrorCode(null);
    setIsSubmitting(true);
    try {
      const product = await save(result.draft);
      // Only after the repository answered: a failure shows no confirmation.
      // An expired product goes to the other tab: there is no row to bring
      // into view here, so the text says where it went.
      if (expirationStatus(product, new Date()).level === 'expired') {
        postNotice({ message: expiredStrings.addedToExpired });
      } else {
        postNotice({
          message: addProductStrings.added,
          highlightProductId: product.id,
        });
      }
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
    dismissSubmitError,
    setValue,
    setExpiration,
    leaveField,
    submit,
    isFavoriteChosen,
    toggleFavorite,
  };
}
