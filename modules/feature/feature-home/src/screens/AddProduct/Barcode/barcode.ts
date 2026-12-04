// A screen reader reads a long number as a quantity; spaced digits are read
// one by one, as they are printed on the package.
export function spellDigits(barcode: string): string {
  return barcode.split('').join(' ');
}
