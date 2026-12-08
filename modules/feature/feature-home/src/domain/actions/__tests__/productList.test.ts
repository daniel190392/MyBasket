import {
  appendPage,
  filterProducts,
  groupByExpiration,
  isFilterActive,
  toListRequest,
} from '../productList';
import { buildProduct, NOW } from '../../product/__tests__/fixtures';

const yogurt = buildProduct({ id: 'yogurt', expirationDate: '2026-10-16' });
const chicken = buildProduct({
  id: 'chicken',
  name: 'Pollo fresco',
  category: 'food',
  expirationDate: '2026-10-18',
});
const milk = buildProduct({
  id: 'milk',
  name: 'Leche entera',
  category: 'drinks',
  expirationDate: '2026-10-27',
});
const pasta = buildProduct({
  id: 'pasta',
  name: 'Pasta integral',
  category: 'food',
  expirationDate: '2027-08-15',
});
const products = [pasta, milk, chicken, yogurt];

const ids = (list: { id: string }[]) => list.map((product) => product.id);

describe('filterProducts', () => {
  it('returns everything without a query or category', () => {
    expect(
      filterProducts(products, { query: '', category: null })
    ).toHaveLength(4);
  });

  it('filters by category', () => {
    const result = filterProducts(products, { query: '', category: 'food' });

    expect(ids(result)).toEqual(['pasta', 'chicken']);
  });

  it('ignores case and surrounding spaces in the query', () => {
    const result = filterProducts(products, {
      query: '  LECHE ',
      category: null,
    });

    expect(ids(result)).toEqual(['milk']);
  });

  it('matches accent-free queries against accented names', () => {
    const accented = buildProduct({ id: 'coffee', name: 'Café molido' });

    expect(
      ids(filterProducts([accented], { query: 'cafe', category: null }))
    ).toEqual(['coffee']);
  });

  it('combines category and query', () => {
    const result = filterProducts(products, {
      query: 'pasta',
      category: 'food',
    });

    expect(ids(result)).toEqual(['pasta']);
  });
});

describe('groupByExpiration', () => {
  it('splits expiring soon from the rest, each sorted by date', () => {
    const groups = groupByExpiration(products, NOW);

    expect(ids(groups.expired)).toEqual([]);
    expect(ids(groups.expiringSoon)).toEqual(['yogurt', 'chicken']);
    expect(ids(groups.rest)).toEqual(['milk', 'pasta']);
  });

  it('keeps expired products apart, the oldest first', () => {
    const lastWeek = buildProduct({
      id: 'last-week',
      expirationDate: '2026-10-08',
    });
    const yesterday = buildProduct({
      id: 'yesterday',
      expirationDate: '2026-10-14',
    });

    const groups = groupByExpiration([yesterday, yogurt, lastWeek], NOW);

    expect(ids(groups.expired)).toEqual(['last-week', 'yesterday']);
    expect(ids(groups.expiringSoon)).toEqual(['yogurt']);
  });

  it('does not mutate the input', () => {
    const input = [pasta, yogurt];

    groupByExpiration(input, NOW);

    expect(ids(input)).toEqual(['pasta', 'yogurt']);
  });
});

describe('isFilterActive', () => {
  it('is inactive without a query or category', () => {
    expect(isFilterActive({ query: '  ', category: null })).toBe(false);
  });

  it('is active with a query or a category', () => {
    expect(isFilterActive({ query: 'leche', category: null })).toBe(true);
    expect(isFilterActive({ query: '', category: 'food' })).toBe(true);
  });
});

describe('toListRequest', () => {
  it('leaves out an empty query and category', () => {
    expect(toListRequest({ query: ' ', category: null })).toEqual({
      cursor: undefined,
      query: undefined,
      category: undefined,
    });
  });

  it('trims the query and carries the category and the cursor', () => {
    expect(
      toListRequest({ query: ' pasta ', category: 'food' }, 'abc')
    ).toEqual({ cursor: 'abc', query: 'pasta', category: 'food' });
  });
});

describe('appendPage', () => {
  it('adds the incoming products after the current ones', () => {
    expect(ids(appendPage([yogurt], [chicken]))).toEqual(['yogurt', 'chicken']);
  });

  it('skips a product that is already loaded', () => {
    expect(ids(appendPage([yogurt, chicken], [chicken, milk]))).toEqual([
      'yogurt',
      'chicken',
      'milk',
    ]);
  });
});
