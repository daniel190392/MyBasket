import {
  countDigitsBefore,
  cursorAfterDigits,
  editEndPosition,
  formatDateInput,
  formatIsoDate,
  parseDateText,
} from '../dateFormat';

import type { DateFormat } from '../dateFormat';

const FORMATS: DateFormat[] = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];

describe('formatDateInput', () => {
  it.each([
    ['DD/MM/YYYY', '31122027', '31/12/2027'],
    ['MM/DD/YYYY', '12312027', '12/31/2027'],
    ['YYYY-MM-DD', '20271231', '2027-12-31'],
  ] as const)('puts the separators of %s on %s', (format, typed, expected) => {
    expect(formatDateInput(typed, '', format)).toBe(expected);
  });

  it('writes the separator only when a digit follows it', () => {
    expect(formatDateInput('31', '3', 'DD/MM/YYYY')).toBe('31');
    expect(formatDateInput('311', '31', 'DD/MM/YYYY')).toBe('31/1');
    expect(formatDateInput('2027', '202', 'YYYY-MM-DD')).toBe('2027');
    expect(formatDateInput('20271', '2027', 'YYYY-MM-DD')).toBe('2027-1');
  });

  it('does not get stuck on a separator when deleting', () => {
    expect(formatDateInput('31/', '31/1', 'DD/MM/YYYY')).toBe('31');
    expect(formatDateInput('31/12/', '31/12/2', 'DD/MM/YYYY')).toBe('31/12');
    expect(formatDateInput('2027-', '2027-1', 'YYYY-MM-DD')).toBe('2027');
    expect(formatDateInput('', '3', 'DD/MM/YYYY')).toBe('');
  });

  it('keeps only the digits and at most eight of them', () => {
    expect(formatDateInput('3a1', '3', 'DD/MM/YYYY')).toBe('31');
    expect(formatDateInput('311220271', '31/12/2027', 'DD/MM/YYYY')).toBe(
      '31/12/2027'
    );
  });

  it('reformats a deletion in the middle without inventing zeros', () => {
    expect(formatDateInput('31/1/2027', '31/12/2027', 'DD/MM/YYYY')).toBe(
      '31/12/027'
    );
  });

  it('puts a pasted date in the format, with or without separators', () => {
    expect(formatDateInput('31/12/2027', '', 'DD/MM/YYYY')).toBe('31/12/2027');
    expect(formatDateInput('31-12-2027', '', 'DD/MM/YYYY')).toBe('31/12/2027');
    expect(formatDateInput('31122027', '', 'DD/MM/YYYY')).toBe('31/12/2027');
    expect(formatDateInput('2027-12-31', '', 'YYYY-MM-DD')).toBe('2027-12-31');
  });

  it('treats a paste over an existing date as a paste', () => {
    expect(formatDateInput('5/3/2027', '31/12/2027', 'DD/MM/YYYY')).toBe(
      '05/03/2027'
    );
  });

  it('completes a pasted day or month of one digit with a zero', () => {
    expect(formatDateInput('5/3/2027', '', 'DD/MM/YYYY')).toBe('05/03/2027');
    expect(formatDateInput('5/3/2027', '', 'MM/DD/YYYY')).toBe('05/03/2027');
    expect(formatDateInput('2027-3-5', '', 'YYYY-MM-DD')).toBe('2027-03-05');
  });
});

describe('parseDateText', () => {
  it.each([
    ['DD/MM/YYYY', '31/12/2027'],
    ['MM/DD/YYYY', '12/31/2027'],
    ['YYYY-MM-DD', '2027-12-31'],
  ] as const)('reads a complete date in %s', (format, text) => {
    expect(parseDateText(text, format)).toBe('2027-12-31');
  });

  it('accepts the last day of a leap February', () => {
    expect(parseDateText('29/02/2028', 'DD/MM/YYYY')).toBe('2028-02-29');
    expect(parseDateText('02/29/2028', 'MM/DD/YYYY')).toBe('2028-02-29');
    expect(parseDateText('2028-02-29', 'YYYY-MM-DD')).toBe('2028-02-29');
  });

  it('accepts a past date: the component knows nothing about expiry', () => {
    expect(parseDateText('01/01/2020', 'DD/MM/YYYY')).toBe('2020-01-01');
  });

  it.each(FORMATS)('rejects an empty or incomplete text in %s', (format) => {
    expect(parseDateText('', format)).toBeNull();
    expect(
      parseDateText(formatDateInput('3112', '', format), format)
    ).toBeNull();
  });

  it.each([
    ['31/02/2027'],
    ['29/02/2027'],
    ['00/01/2027'],
    ['15/13/2027'],
    ['31/04/2027'],
    ['01/01/0000'],
  ])('rejects %s as impossible', (text) => {
    expect(parseDateText(text, 'DD/MM/YYYY')).toBeNull();
  });

  it('rejects the same impossible dates in the other formats', () => {
    expect(parseDateText('02/31/2027', 'MM/DD/YYYY')).toBeNull();
    expect(parseDateText('2027-02-31', 'YYYY-MM-DD')).toBeNull();
    expect(parseDateText('2027-13-01', 'YYYY-MM-DD')).toBeNull();
  });

  describe('with a maximum date', () => {
    const maxDate = '2036-12-18';

    it('includes the maximum day itself', () => {
      expect(parseDateText('18/12/2036', 'DD/MM/YYYY', maxDate)).toBe(
        '2036-12-18'
      );
    });

    it('rejects a day after it, in every format', () => {
      expect(parseDateText('19/12/2036', 'DD/MM/YYYY', maxDate)).toBeNull();
      expect(parseDateText('12/19/2036', 'MM/DD/YYYY', maxDate)).toBeNull();
      expect(parseDateText('2037-01-01', 'YYYY-MM-DD', maxDate)).toBeNull();
    });
  });
});

describe('formatIsoDate', () => {
  it.each([
    ['DD/MM/YYYY', '31/12/2027'],
    ['MM/DD/YYYY', '12/31/2027'],
    ['YYYY-MM-DD', '2027-12-31'],
  ] as const)('writes a picked day in %s', (format, expected) => {
    expect(formatIsoDate('2027-12-31', format)).toBe(expected);
  });

  it('gives back the same day once parsed', () => {
    FORMATS.forEach((format) => {
      expect(parseDateText(formatIsoDate('2027-03-05', format), format)).toBe(
        '2027-03-05'
      );
    });
  });
});

describe('editEndPosition', () => {
  it('is the end of the text when typing or deleting at the end', () => {
    expect(editEndPosition('31/1', '31/12')).toBe(5);
    expect(editEndPosition('31/12/2', '31/12/')).toBe(6);
    expect(editEndPosition('', '31')).toBe(2);
  });

  it('is where the edit ended when it was in the middle', () => {
    expect(editEndPosition('31/12/2027', '31/1/2027')).toBe(4);
    expect(editEndPosition('31/12/2027', '31/152/2027')).toBe(5);
  });

  it('does not move when nothing changed', () => {
    expect(editEndPosition('31/12', '31/12')).toBe(5);
  });
});

describe('cursor', () => {
  it('counts the digits before a position', () => {
    expect(countDigitsBefore('31/12/2027', 4)).toBe(3);
    expect(countDigitsBefore('31/12/2027', 0)).toBe(0);
  });

  it('puts the cursor after the given number of digits', () => {
    expect(cursorAfterDigits('31/12/2027', 0)).toBe(0);
    expect(cursorAfterDigits('31/12/2027', 2)).toBe(2);
    expect(cursorAfterDigits('31/12/2027', 3)).toBe(4);
    expect(cursorAfterDigits('31/12/2027', 8)).toBe(10);
  });

  it('keeps the cursor in place when a middle digit is corrected', () => {
    const typed = '31/52/2027';
    const digitsBefore = countDigitsBefore(typed, 4);
    const formatted = formatDateInput(typed, '31/12/2027', 'DD/MM/YYYY');

    expect(cursorAfterDigits(formatted, digitsBefore)).toBe(4);
  });
});
