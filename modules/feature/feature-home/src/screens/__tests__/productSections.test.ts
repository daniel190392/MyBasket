import { productSections } from '../productSections';
import { buildProduct, NOW } from '../../domain/product/__tests__/fixtures';

const titles = (dates: string[]) =>
  productSections(
    dates.map((expirationDate, index) =>
      buildProduct({ id: String(index), expirationDate })
    ),
    NOW
  ).map((section) => section.title);

describe('productSections', () => {
  it('goes from expired to the rest of the pantry', () => {
    expect(titles(['2027-01-01', '2026-10-16', '2026-10-01'])).toEqual([
      'Caducados',
      'Por caducar',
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
