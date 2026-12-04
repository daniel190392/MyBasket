import { spellDigits } from '../barcode';

describe('spellDigits', () => {
  it('separates every digit and keeps leading zeros', () => {
    expect(spellDigits('0042')).toBe('0 0 4 2');
  });
});
