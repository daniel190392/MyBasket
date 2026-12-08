import {
  expirationBadge,
  expirationLabel,
  quantityLabel,
} from '../productLabels';
import { buildProduct, NOW } from '../../domain/product/__tests__/fixtures';

// `NOW` is 15 October 2026.
const expiringOn = (expirationDate: string) => buildProduct({ expirationDate });

describe('quantityLabel', () => {
  it('counts units when there is no packaging', () => {
    expect(quantityLabel({ count: 4 })).toBe('4 unidades');
    expect(quantityLabel({ count: 1 })).toBe('1 unidad');
  });

  it('counts the packaging when there is one', () => {
    expect(quantityLabel({ count: 2, packaging: 'bottle' })).toBe('2 botellas');
    expect(quantityLabel({ count: 1, packaging: 'box' })).toBe('1 caja');
  });

  it('adds what each package holds after the count', () => {
    expect(
      quantityLabel({
        count: 2,
        packaging: 'bottle',
        content: { size: 1, unit: 'l' },
      })
    ).toBe('2 botellas · 1 l');
  });

  it('keeps the content when there is no packaging', () => {
    expect(quantityLabel({ count: 1, content: { size: 500, unit: 'g' } })).toBe(
      '1 unidad · 500 g'
    );
  });
});

describe('expirationLabel', () => {
  it.each([
    ['2026-09-15', 'Caducado'],
    ['2026-09-16', 'Caducó hace 29 días'],
    ['2026-10-13', 'Caducó hace 2 días'],
    ['2026-10-14', 'Caducó hace 1 día'],
    ['2026-10-15', 'Caduca hoy'],
    ['2026-10-16', 'Caduca mañana'],
    ['2026-10-17', 'Caduca en 2 días'],
    ['2026-11-13', 'Caduca en 29 días'],
    ['2026-11-14', 'Caduca en 1 mes'],
    ['2026-12-13', 'Caduca en 1 mes'],
    ['2026-12-14', 'Caduca en 2 meses'],
  ])('says about %s: %s', (date, label) => {
    expect(expirationLabel(expiringOn(date), NOW)).toBe(label);
  });
});

describe('expirationBadge', () => {
  it.each([
    ['2026-10-14', 'danger', 'alertTriangle'],
    ['2026-10-15', 'warning', 'clock'],
    ['2026-10-25', 'warning', 'clock'],
    ['2026-10-26', 'neutral', undefined],
  ])('draws %s as %s', (date, variant, icon) => {
    const badge = expirationBadge(expiringOn(date), NOW);

    expect([badge.variant, badge.icon]).toEqual([variant, icon]);
  });
});
