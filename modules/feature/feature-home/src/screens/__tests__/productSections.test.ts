import {
  isSectionIncomplete,
  locateProduct,
  productSections,
} from '../productSections';
import { buildProduct, NOW } from '../../domain/product/__tests__/fixtures';

const titles = (dates: string[]) =>
  productSections(
    dates.map((expirationDate, index) =>
      buildProduct({ id: String(index), expirationDate })
    ),
    NOW
  ).map((section) => section.title);

describe('productSections', () => {
  it('goes from expiring soon to the rest of the pantry', () => {
    expect(titles(['2027-01-01', '2026-10-16'])).toEqual([
      'Por caducar',
      'Resto de la despensa',
    ]);
  });

  it('leaves the expired to their own tab', () => {
    expect(titles(['2026-10-01', '2027-01-01'])).toEqual([
      'Resto de la despensa',
    ]);
  });

  it('leaves out the sections without products', () => {
    expect(titles(['2027-01-01'])).toEqual(['Resto de la despensa']);
  });

  it('has no sections for an empty pantry', () => {
    expect(titles([])).toEqual([]);
  });
});

describe('locateProduct', () => {
  const sections = productSections(
    [
      buildProduct({ id: 'a', expirationDate: '2026-10-16' }),
      buildProduct({ id: 'b', expirationDate: '2027-01-01' }),
      buildProduct({ id: 'c', expirationDate: '2027-02-01' }),
    ],
    NOW
  );

  it('gives the section and the position of the product', () => {
    expect(locateProduct(sections, 'a')).toEqual({
      sectionIndex: 0,
      itemIndex: 0,
    });
    expect(locateProduct(sections, 'c')).toEqual({
      sectionIndex: 1,
      itemIndex: 1,
    });
  });

  it('is null when the list does not show the product', () => {
    expect(locateProduct(sections, 'missing')).toBeNull();
    expect(locateProduct([], 'a')).toBeNull();
  });
});

describe('isSectionIncomplete', () => {
  const sections = productSections(
    [
      buildProduct({ id: 'a', expirationDate: '2026-10-16' }),
      buildProduct({ id: 'b', expirationDate: '2027-01-01' }),
    ],
    NOW
  );

  it('marks only the last section while pages remain', () => {
    expect(isSectionIncomplete(sections, 0, true)).toBe(false);
    expect(isSectionIncomplete(sections, 1, true)).toBe(true);
  });

  it('marks none once everything is loaded', () => {
    expect(isSectionIncomplete(sections, 1, false)).toBe(false);
  });
});
