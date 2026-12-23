// The same rule as the server (`MyBasketBackend/src/lib/gtin.ts`): EAN-8,
// UPC-A, EAN-13 and GTIN-14 are one family of numbers, and padding with zeros
// on the left to 14 digits gives one canonical form. The one thing the server
// never sees is a UPC-E: eight digits look like an EAN-8, so only the app,
// which knows the format the camera read, can expand it to the UPC-A.
const GTIN_LENGTHS = [8, 12, 13, 14];
const GTIN_14_LENGTH = 14;
const UPC_E_FORMAT = 'UPC_E';

// The last digit is a check digit: from the right, the digits before it weigh
// 3, 1, 3, 1... and the total plus the check digit must be a multiple of 10.
function hasValidCheckDigit(digits: string): boolean {
  const checkDigit = Number(digits[digits.length - 1]);
  let sum = 0;
  for (
    let position = digits.length - 2, weight = 3;
    position >= 0;
    position--
  ) {
    sum += Number(digits[position]) * weight;
    weight = weight === 3 ? 1 : 3;
  }
  return (10 - (sum % 10)) % 10 === checkDigit;
}

// UPC-E squeezes the zeros of a UPC-A out: its last body digit says where
// they go. Only number systems 0 and 1 exist.
function expandUpcE(upcE: string): string | null {
  if (!/^[01]\d{7}$/.test(upcE)) return null;
  const [system, d1, d2, d3, d4, d5, d6] = upcE;
  const check = upcE[7];
  switch (d6) {
    case '0':
    case '1':
    case '2':
      return `${system}${d1}${d2}${d6}0000${d3}${d4}${d5}${check}`;
    case '3':
      return `${system}${d1}${d2}${d3}00000${d4}${d5}${check}`;
    case '4':
      return `${system}${d1}${d2}${d3}${d4}00000${d5}${check}`;
    default:
      return `${system}${d1}${d2}${d3}${d4}${d5}0000${d6}${check}`;
  }
}

// The digits to keep for a code that was read: the code itself, or its UPC-A
// when it is a UPC-E. Null when it is not a valid barcode. `format` is what
// the scanner says; a code typed by hand has none and eight digits are an
// EAN-8.
export function readBarcode(raw: string, format?: string): string | null {
  if (!/^\d+$/.test(raw)) return null;
  const digits = format === UPC_E_FORMAT ? expandUpcE(raw) : raw;
  if (digits === null) return null;
  if (!GTIN_LENGTHS.includes(digits.length)) return null;
  return hasValidCheckDigit(digits) ? digits : null;
}

// Returns the 14-digit GTIN, or null when the value is not a valid code.
export function normalizeGtin(raw: string, format?: string): string | null {
  const digits = readBarcode(raw, format);
  return digits === null ? null : digits.padStart(GTIN_14_LENGTH, '0');
}
