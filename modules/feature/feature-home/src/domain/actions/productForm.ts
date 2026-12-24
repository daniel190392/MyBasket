import { normalizeGtin } from './gtin';

import type {
  MeasureUnit,
  Packaging,
  PackageContent,
  ProductCategory,
  ProductDraft,
} from '../product/product';

// The raw text of the form: validation turns it into a draft.
export interface ProductFormValues {
  // Read with the camera, never typed. Optional.
  barcode: string | null;
  name: string;
  category: ProductCategory;
  // How many packages.
  countText: string;
  packaging: Packaging | null;
  // What each package holds: both parts or none.
  contentSizeText: string;
  contentUnit: MeasureUnit | null;
  // What the date field shows, as DD/MM/YYYY.
  expirationText: string;
  // What the date field reports for that text: `YYYY-MM-DD`, or `null` while it
  // is empty, incomplete or not a real day.
  expirationDate: string | null;
}

export type ProductFormField = 'name' | 'count' | 'content' | 'expirationDate';

export type ProductFormErrors = Partial<Record<ProductFormField, true>>;

export type ProductFormResult =
  | { isValid: true; draft: ProductDraft }
  | { isValid: false; errors: ProductFormErrors };

const COUNT_PATTERN = /^\d+$/;
const DECIMAL_PATTERN = /^\d+([.,]\d+)?$/;

// Packages are whole (2 bottles, not 1.5) and a new product has at least one.
export function parseCount(text: string): number | null {
  const trimmed = text.trim();
  if (!COUNT_PATTERN.test(trimmed)) return null;
  const count = Number(trimmed);
  return count > 0 ? count : null;
}

// Accepts a comma as the decimal separator, as the keyboard offers it.
export function parseContentSize(text: string): number | null {
  const trimmed = text.trim();
  if (!DECIMAL_PATTERN.test(trimmed)) return null;
  const size = Number(trimmed.replace(',', '.'));
  return size > 0 ? size : null;
}

// `undefined` means no content was entered; `null` means it is incomplete or
// invalid, because the backend takes the size and its unit as a pair.
export function parseContent(
  sizeText: string,
  unit: MeasureUnit | null
): PackageContent | undefined | null {
  if (sizeText.trim() === '' && unit === null) return undefined;

  const size = parseContentSize(sizeText);
  return size === null || unit === null ? null : { size, unit };
}

export function validateProductForm(
  values: ProductFormValues
): ProductFormResult {
  const name = values.name.trim();
  const count = parseCount(values.countText);
  const content = parseContent(values.contentSizeText, values.contentUnit);
  const { expirationDate } = values;

  const errors: ProductFormErrors = {
    ...(name === '' && { name: true }),
    ...(count === null && { count: true }),
    ...(content === null && { content: true }),
    ...(expirationDate === null && { expirationDate: true }),
  };

  if (
    name === '' ||
    count === null ||
    content === null ||
    expirationDate === null
  ) {
    return { isValid: false, errors };
  }

  const gtin = values.barcode ? normalizeGtin(values.barcode) : null;

  return {
    isValid: true,
    draft: {
      ...(gtin && { barcode: gtin }),
      name,
      category: values.category,
      quantity: {
        count,
        ...(values.packaging && { packaging: values.packaging }),
        ...(content && { content }),
      },
      expirationDate,
    },
  };
}

// What the form shows while it is being filled in.
export interface ProductFormState {
  values: ProductFormValues;
  errors: ProductFormErrors;
  // Fields the user has changed: only those are checked when left.
  editedFields: Partial<Record<ProductFormField, true>>;
}

const FIELD_OF_VALUE: Partial<
  Record<keyof ProductFormValues, ProductFormField>
> = {
  name: 'name',
  countText: 'count',
  contentSizeText: 'content',
  contentUnit: 'content',
  expirationText: 'expirationDate',
};

// Changing a value clears the error of its field until it is checked again.
export function editFormValue<Key extends keyof ProductFormValues>(
  state: ProductFormState,
  key: Key,
  value: ProductFormValues[Key]
): ProductFormState {
  const values = { ...state.values, [key]: value };
  const field = FIELD_OF_VALUE[key];
  if (!field) return { ...state, values };

  return {
    values,
    errors: { ...state.errors, [field]: undefined },
    editedFields: { ...state.editedFields, [field]: true },
  };
}

// The date field reports the text and the date together; both are stored and
// the error of the date is cleared like for any other edit.
export function editExpirationDate(
  state: ProductFormState,
  text: string,
  date: string | null
): ProductFormState {
  const edited = editFormValue(state, 'expirationText', text);
  return { ...edited, values: { ...edited.values, expirationDate: date } };
}

export function leaveFormField(
  state: ProductFormState,
  field: ProductFormField
): ProductFormState {
  // An empty date is only reported on submit.
  const isEmptyDate =
    field === 'expirationDate' && state.values.expirationText.trim() === '';
  if (!state.editedFields[field] || isEmptyDate) return state;

  const result = validateProductForm(state.values);
  if (result.isValid || !result.errors[field]) return state;

  return { ...state, errors: { ...state.errors, [field]: true } };
}
