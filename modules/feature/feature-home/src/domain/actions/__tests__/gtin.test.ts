import { normalizeGtin, readBarcode } from '../gtin';

// Vectors shared with the server: `MyBasketBackend/src/lib/gtin.ts`.
const EAN_13 = '4006381333931';
const UPC_A = '036000291452';
const EAN_8 = '73513537';
const GTIN_14 = '10012345678902';
// The same product as a UPC-E and as a UPC-A.
const UPC_E_PAIRS: [string, string][] = [
  ['04252614', '042100005264'], // last body digit 0-2
  ['01234565', '012345000065'], // 5-9
  ['01234531', '012300000451'], // 3
  ['01234543', '012340000053'], // 4
];

describe('normalizeGtin', () => {
  it('pads every length of the family to 14 digits', () => {
    expect(normalizeGtin(EAN_13)).toBe('04006381333931');
    expect(normalizeGtin(UPC_A)).toBe('00036000291452');
    expect(normalizeGtin(EAN_8)).toBe('00000073513537');
    expect(normalizeGtin(GTIN_14)).toBe(GTIN_14);
  });

  it('gives the same GTIN to a UPC-A and to its EAN-13', () => {
    expect(normalizeGtin(`0${UPC_A}`)).toBe(normalizeGtin(UPC_A));
  });

  it('takes eight digits without a format as an EAN-8', () => {
    expect(normalizeGtin('04252614')).toBeNull();
    expect(normalizeGtin(EAN_8, 'EAN_8')).toBe('00000073513537');
  });

  it.each(UPC_E_PAIRS)('expands the UPC-E %s to the UPC-A %s', (upcE, upcA) => {
    expect(normalizeGtin(upcE, 'UPC_E')).toBe(normalizeGtin(upcA));
  });

  it('rejects a wrong check digit, letters, spaces and odd lengths', () => {
    expect(normalizeGtin('4006381333932')).toBeNull();
    expect(normalizeGtin('40063813339x1')).toBeNull();
    expect(normalizeGtin(' 4006381333931')).toBeNull();
    expect(normalizeGtin('400638133393')).toBeNull();
    expect(normalizeGtin('')).toBeNull();
  });

  it('rejects a UPC-E with a wrong check digit or number system', () => {
    expect(normalizeGtin('04252615', 'UPC_E')).toBeNull();
    expect(normalizeGtin('24252614', 'UPC_E')).toBeNull();
    expect(normalizeGtin(EAN_13, 'UPC_E')).toBeNull();
  });
});

describe('readBarcode', () => {
  it('keeps the printed digits and expands a UPC-E', () => {
    expect(readBarcode(EAN_13, 'EAN_13')).toBe(EAN_13);
    expect(readBarcode('04252614', 'UPC_E')).toBe('042100005264');
  });

  it('is null for a code that is not valid', () => {
    expect(readBarcode('123')).toBeNull();
  });
});
