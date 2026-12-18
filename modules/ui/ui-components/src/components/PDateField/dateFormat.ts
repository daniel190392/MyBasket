export type DateFormat = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

type DateField = 'day' | 'month' | 'year';

const LAYOUTS: Record<
  DateFormat,
  { fields: DateField[]; separator: string; groupSizes: number[] }
> = {
  'DD/MM/YYYY': {
    fields: ['day', 'month', 'year'],
    separator: '/',
    groupSizes: [2, 2, 4],
  },
  'MM/DD/YYYY': {
    fields: ['month', 'day', 'year'],
    separator: '/',
    groupSizes: [2, 2, 4],
  },
  'YYYY-MM-DD': {
    fields: ['year', 'month', 'day'],
    separator: '-',
    groupSizes: [4, 2, 2],
  },
};

const MAX_DIGITS = 8;
// What a pasted date can use between its numbers.
const PASTED_SEPARATOR = '[/\\-.]';

function extractDigits(text: string): string {
  return text.replace(/\D/g, '');
}

function pad(value: string, length: number): string {
  return value.padStart(length, '0');
}

// A separator is written only when a digit follows it, so deleting from
// `31/1` leaves `31` and never stops at the slash.
function formatDigits(digits: string, format: DateFormat): string {
  const { groupSizes, separator } = LAYOUTS[format];
  const groups: string[] = [];
  let start = 0;
  for (const size of groupSizes) {
    if (start >= digits.length) break;
    groups.push(digits.slice(start, start + size));
    start += size;
  }
  return groups.join(separator);
}

// `5/3/2027` pasted into a day-first field becomes `05/03/2027`: a number of
// one digit in a date that has separators cannot be anything else.
function completePastedGroups(text: string, format: DateFormat): string {
  const { groupSizes } = LAYOUTS[format];
  const groupPatterns = groupSizes.map((size) =>
    size === 4 ? '(\\d{4})' : '(\\d{1,2})'
  );
  const match = new RegExp(`^${groupPatterns.join(PASTED_SEPARATOR)}$`).exec(
    text.trim()
  );
  if (!match) return text;
  return match
    .slice(1)
    .map((group, index) => pad(group, groupSizes[index]))
    .join('');
}

// The text the field shows for what the user typed or pasted. A change of more
// than one character is a paste (also over a selection); a single edit never
// completes groups, or deleting a digit from `31/12/2027` would insert a zero.
export function formatDateInput(
  text: string,
  previousText: string,
  format: DateFormat
): string {
  const isPaste = Math.abs(text.length - previousText.length) > 1;
  const source = isPaste ? completePastedGroups(text, format) : text;
  return formatDigits(extractDigits(source).slice(0, MAX_DIGITS), format);
}

// Where an edit ended in the new text, found by comparing it with the old one:
// the cursor sits there after typing, pasting or deleting. It equals the length
// of the text for an edit at the end. The selection events cannot give it,
// because they arrive after the change and lag behind when typing fast.
export function editEndPosition(previousText: string, text: string): number {
  const shortest = Math.min(previousText.length, text.length);
  let prefix = 0;
  while (prefix < shortest && previousText[prefix] === text[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < shortest - prefix &&
    previousText[previousText.length - 1 - suffix] ===
      text[text.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  return text.length - suffix;
}

// How many digits sit before a cursor position: what survives reformatting.
export function countDigitsBefore(text: string, position: number): number {
  return extractDigits(text.slice(0, position)).length;
}

// Where the cursor goes after the text was reformatted, so correcting a digit
// in the middle does not send it to the end.
export function cursorAfterDigits(
  formatted: string,
  digitCount: number
): number {
  let seen = 0;
  for (let index = 0; index < formatted.length; index += 1) {
    if (seen === digitCount) return index;
    if (/\d/.test(formatted[index])) seen += 1;
  }
  return formatted.length;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(month: number, year: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

// Returns `YYYY-MM-DD` when the text is a complete date that exists (31/02 is
// rejected, not rolled over) and is not after `maxDate`; otherwise `null`.
export function parseDateText(
  text: string,
  format: DateFormat,
  maxDate?: string
): string | null {
  const digits = extractDigits(text);
  if (digits.length !== MAX_DIGITS) return null;

  const { fields, groupSizes } = LAYOUTS[format];
  const parts: Record<DateField, number> = { day: 0, month: 0, year: 0 };
  let start = 0;
  fields.forEach((field, index) => {
    parts[field] = Number(digits.slice(start, start + groupSizes[index]));
    start += groupSizes[index];
  });

  const { day, month, year } = parts;
  const exists =
    year >= 1 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(month, year);
  if (!exists) return null;

  const isoDate = `${pad(String(year), 4)}-${pad(String(month), 2)}-${pad(String(day), 2)}`;
  // Fixed-width ISO dates sort as text.
  return maxDate !== undefined && isoDate > maxDate ? null : isoDate;
}

// The text for a day chosen elsewhere, such as the system picker.
export function formatIsoDate(isoDate: string, format: DateFormat): string {
  const [year, month, day] = isoDate.split('-');
  const parts: Record<DateField, string> = { day, month, year };
  const { fields, separator } = LAYOUTS[format];
  return fields.map((field) => parts[field]).join(separator);
}
