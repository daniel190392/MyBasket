import {
  editExpirationDate,
  editFormValue,
  leaveFormField,
  parseContentSize,
  parseCount,
  validateProductForm,
} from '../productForm';

import type { ProductFormState, ProductFormValues } from '../productForm';

const validValues: ProductFormValues = {
  barcode: null,
  name: 'Arroz integral',
  category: 'food',
  countText: '2',
  packaging: null,
  contentSizeText: '',
  contentUnit: null,
  expirationText: '01/12/2026',
  expirationDate: '2026-12-01',
};

describe('parseCount', () => {
  it.each([
    ['2', 2],
    ['1', 1],
    [' 3 ', 3],
  ])('reads %s as %d', (text, expected) => {
    expect(parseCount(text)).toBe(expected);
  });

  it.each([[''], ['0'], ['00'], ['-1'], ['1.5'], ['1,5'], ['abc'], ['1e3']])(
    'rejects %s',
    (text) => {
      expect(parseCount(text)).toBeNull();
    }
  );
});

describe('parseContentSize', () => {
  it.each([
    ['1', 1],
    ['1.5', 1.5],
    ['1,5', 1.5],
    [' 500 ', 500],
  ])('reads %s as %d', (text, expected) => {
    expect(parseContentSize(text)).toBe(expected);
  });

  it.each([[''], ['0'], ['-1'], ['abc'], ['1,2,3']])('rejects %s', (text) => {
    expect(parseContentSize(text)).toBeNull();
  });
});

describe('validateProductForm', () => {
  it('puts the barcode in the draft as a 14-digit GTIN', () => {
    const result = validateProductForm({
      ...validValues,
      barcode: '4006381333931',
    });

    expect(result).toMatchObject({
      isValid: true,
      draft: { barcode: '04006381333931' },
    });
  });

  it('leaves out a barcode that is not valid', () => {
    const result = validateProductForm({
      ...validValues,
      barcode: '4006381333932',
    });

    expect(result).toMatchObject({ isValid: true });
    expect(result).not.toHaveProperty('draft.barcode');
  });

  it('leaves the barcode out when none was scanned', () => {
    const result = validateProductForm(validValues);

    expect(result.isValid && 'barcode' in result.draft).toBe(false);
  });

  it('builds a draft with only a count when nothing else is chosen', () => {
    expect(validateProductForm(validValues)).toEqual({
      isValid: true,
      draft: {
        name: 'Arroz integral',
        category: 'food',
        quantity: { count: 2 },
        expirationDate: '2026-12-01',
      },
    });
  });

  it('adds the packaging when one is chosen', () => {
    const result = validateProductForm({
      ...validValues,
      packaging: 'bottle',
    });

    expect(result).toEqual(
      expect.objectContaining({
        draft: expect.objectContaining({
          quantity: { count: 2, packaging: 'bottle' },
        }),
      })
    );
  });

  it('adds the content of each package when size and unit are given', () => {
    const result = validateProductForm({
      ...validValues,
      packaging: 'bottle',
      contentSizeText: '1,5',
      contentUnit: 'l',
    });

    expect(result).toEqual(
      expect.objectContaining({
        draft: expect.objectContaining({
          quantity: {
            count: 2,
            packaging: 'bottle',
            content: { size: 1.5, unit: 'l' },
          },
        }),
      })
    );
  });

  it('trims the name', () => {
    const result = validateProductForm({ ...validValues, name: '  Leche  ' });

    expect(result).toEqual(
      expect.objectContaining({
        draft: expect.objectContaining({ name: 'Leche' }),
      })
    );
  });

  it('accepts a date in the past', () => {
    expect(
      validateProductForm({ ...validValues, expirationDate: '2020-01-01' })
        .isValid
    ).toBe(true);
  });

  it.each([[''], ['0'], ['-1'], ['1.5']])(
    'rejects the count "%s"',
    (countText) => {
      expect(validateProductForm({ ...validValues, countText })).toEqual({
        isValid: false,
        errors: { count: true },
      });
    }
  );

  it.each([
    ['a size without a unit', { contentSizeText: '1', contentUnit: null }],
    [
      'a unit without a size',
      { contentSizeText: '', contentUnit: 'l' as const },
    ],
    ['a zero size', { contentSizeText: '0', contentUnit: 'l' as const }],
  ])('rejects %s', (_label, content) => {
    expect(validateProductForm({ ...validValues, ...content })).toEqual({
      isValid: false,
      errors: { content: true },
    });
  });

  it('reports every invalid field at once', () => {
    expect(
      validateProductForm({
        ...validValues,
        name: '   ',
        countText: '',
        contentSizeText: '1',
        expirationDate: null,
      })
    ).toEqual({
      isValid: false,
      errors: {
        name: true,
        count: true,
        content: true,
        expirationDate: true,
      },
    });
  });

  it('reports only the invalid field', () => {
    expect(validateProductForm({ ...validValues, countText: '1,5' })).toEqual({
      isValid: false,
      errors: { count: true },
    });
  });
});

const rejectedForm: ProductFormState = {
  values: {
    ...validValues,
    name: '',
    countText: '0',
    contentSizeText: '1',
    expirationText: '31/02/2026',
    expirationDate: null,
  },
  errors: { name: true, count: true, content: true, expirationDate: true },
  editedFields: {},
};

describe('editFormValue', () => {
  it.each([
    ['name', 'name', 'L'],
    ['countText', 'count', '2'],
    ['contentSizeText', 'content', '2'],
    ['contentUnit', 'content', 'l'],
    ['expirationText', 'expirationDate', '0'],
  ] as const)('on %s clears only the %s error', (key, field, value) => {
    const state = editFormValue(rejectedForm, key, value);

    expect(state.values[key]).toBe(value);
    expect(state.errors).toEqual({
      ...rejectedForm.errors,
      [field]: undefined,
    });
  });

  it('keeps the errors when the value has no field to check', () => {
    const state = editFormValue(rejectedForm, 'category', 'drinks');

    expect(state.errors).toEqual(rejectedForm.errors);
  });

  it('leaves no error once every rejected field is corrected', () => {
    let state = editFormValue(rejectedForm, 'name', 'Leche');
    state = editFormValue(state, 'countText', '1');
    state = editFormValue(state, 'contentUnit', 'l');
    state = editFormValue(state, 'expirationText', '31/12/2027');

    expect(state.errors).toEqual({});
  });
});

describe('editExpirationDate', () => {
  it('stores the text and the date the field reported', () => {
    const state = editExpirationDate(rejectedForm, '31/12/2027', '2027-12-31');

    expect(state.values.expirationText).toBe('31/12/2027');
    expect(state.values.expirationDate).toBe('2027-12-31');
  });

  it('clears only the error of the date', () => {
    const state = editExpirationDate(rejectedForm, '31/1', null);

    expect(state.errors).toEqual({
      ...rejectedForm.errors,
      expirationDate: undefined,
    });
  });

  it('is rejected on submit while the date is incomplete', () => {
    const state = editExpirationDate(
      { values: validValues, errors: {}, editedFields: {} },
      '31/1',
      null
    );

    expect(validateProductForm(state.values)).toEqual({
      isValid: false,
      errors: { expirationDate: true },
    });
  });
});

describe('leaveFormField', () => {
  const emptyForm: ProductFormState = {
    values: {
      ...validValues,
      name: '',
      countText: '',
      expirationText: '',
      expirationDate: null,
    },
    errors: {},
    editedFields: {},
  };

  it.each([
    ['name', 'name', '  '],
    ['countText', 'count', '0'],
    ['contentSizeText', 'content', '1'],
    ['expirationText', 'expirationDate', '31/02/2026'],
  ] as const)('reports an invalid %s', (key, field, value) => {
    const state = leaveFormField(editFormValue(emptyForm, key, value), field);

    expect(state.errors[field]).toBe(true);
  });

  it('reports a name erased after typing it', () => {
    const typed = editFormValue(emptyForm, 'name', 'L');
    const erased = editFormValue(typed, 'name', '');

    expect(leaveFormField(erased, 'name').errors.name).toBe(true);
  });

  it('reports nothing for a field that was not changed', () => {
    expect(leaveFormField(emptyForm, 'name')).toBe(emptyForm);
  });

  it('reports nothing for a valid value', () => {
    const state = editFormValue(emptyForm, 'countText', '1');

    expect(leaveFormField(state, 'count')).toBe(state);
  });

  it('does not report an empty date', () => {
    const state = editFormValue(emptyForm, 'expirationText', '');

    expect(leaveFormField(state, 'expirationDate')).toBe(state);
  });

  it('reports only the field that was left', () => {
    const state = editFormValue(emptyForm, 'countText', '0');

    expect(leaveFormField(state, 'count').errors).toEqual({ count: true });
  });
});
