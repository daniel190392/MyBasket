import { toBackendDraft, toProduct } from '../productMapping';

import type { BackendProduct } from '../productMapping';

const backendProduct: BackendProduct = {
  productId: 'a1',
  name: 'Milk',
  quantity: 2,
  expirationDate: '2026-12-01',
  packaging: 'bottle',
  size: 1,
  sizeUnit: 'L',
  category: 'Dairy',
};

describe('toProduct', () => {
  it('maps the identity, name and expiration date as they come', () => {
    expect(toProduct(backendProduct)).toEqual(
      expect.objectContaining({
        id: 'a1',
        name: 'Milk',
        expirationDate: '2026-12-01',
      })
    );
  });

  it('reads the barcode of a product that has one', () => {
    expect(
      toProduct({ ...backendProduct, barcode: '04006381333931' }).barcode
    ).toBe('04006381333931');
  });

  it('leaves the barcode out of a product without one', () => {
    expect(toProduct(backendProduct)).not.toHaveProperty('barcode');
  });

  it('maps the packages, their kind and what each holds, ignoring case', () => {
    expect(toProduct(backendProduct).quantity).toEqual({
      count: 2,
      packaging: 'bottle',
      content: { size: 1, unit: 'l' },
    });
  });

  it('keeps only the count when nothing else is set', () => {
    const bare: BackendProduct = {
      productId: 'a1',
      name: 'Milk',
      quantity: 2,
      expirationDate: '2026-12-01',
    };

    expect(toProduct(bare).quantity).toEqual({ count: 2 });
  });

  it('drops a packaging the home does not know', () => {
    expect(
      toProduct({ ...backendProduct, packaging: 'crate' }).quantity
    ).toEqual({ count: 2, content: { size: 1, unit: 'l' } });
  });

  it('drops the size together with a unit the home does not know', () => {
    expect(toProduct({ ...backendProduct, sizeUnit: 'oz' }).quantity).toEqual({
      count: 2,
      packaging: 'bottle',
    });
  });

  it('normalizes the case of a known category', () => {
    expect(
      toProduct({ ...backendProduct, category: ' DRINKS ' }).category
    ).toBe('drinks');
  });

  it('reads the "other" category', () => {
    expect(toProduct({ ...backendProduct, category: 'other' }).category).toBe(
      'other'
    );
  });

  it.each([['pantry'], [undefined]])(
    'falls back to food for the category %s',
    (category) => {
      expect(toProduct({ ...backendProduct, category }).category).toBe('food');
    }
  );
});

describe('toBackendDraft', () => {
  const draft = {
    name: 'Milk',
    category: 'dairy' as const,
    expirationDate: '2026-12-01',
  };

  it('asks to keep the product as a favorite only when chosen', () => {
    const body = { ...draft, quantity: { count: 1 } };

    expect(toBackendDraft({ ...body, favorite: true }).favorite).toBe(true);
    expect(toBackendDraft(body)).not.toHaveProperty('favorite');
  });

  it('sends the barcode when the product has one', () => {
    const body = toBackendDraft({
      ...draft,
      quantity: { count: 1 },
      barcode: '04006381333931',
    });

    expect(body).toMatchObject({ barcode: '04006381333931' });
  });

  it('sends no barcode for a product without one', () => {
    const body = toBackendDraft({ ...draft, quantity: { count: 1 } });

    expect(body).not.toHaveProperty('barcode');
  });

  it('sends a bare count as the quantity only', () => {
    expect(toBackendDraft({ ...draft, quantity: { count: 3 } })).toEqual({
      name: 'Milk',
      category: 'dairy',
      expirationDate: '2026-12-01',
      quantity: 3,
    });
  });

  it('sends the packaging and the content as the size with its unit', () => {
    expect(
      toBackendDraft({
        ...draft,
        quantity: {
          count: 2,
          packaging: 'bottle',
          content: { size: 1.5, unit: 'l' },
        },
      })
    ).toEqual({
      name: 'Milk',
      category: 'dairy',
      expirationDate: '2026-12-01',
      quantity: 2,
      packaging: 'bottle',
      size: 1.5,
      sizeUnit: 'l',
    });
  });
});
