import { productCountLabel, productCountSpoken } from '../strings';

describe('productCountLabel', () => {
  it('writes the exact count', () => {
    expect(productCountLabel(1)).toBe('1 producto');
    expect(productCountLabel(12)).toBe('12 productos');
  });

  it('adds a plus when the count is incomplete', () => {
    expect(productCountLabel(12, true)).toBe('12+ productos');
  });
});

describe('productCountSpoken', () => {
  it('says "o más" for an incomplete count', () => {
    expect(productCountSpoken(12, true)).toBe('12 o más productos');
  });

  it('reads an exact count as its label', () => {
    expect(productCountSpoken(1)).toBe('1 producto');
  });
});
