import type { DatePicker, DatePickRequest } from '../ports/DatePicker';

const DAYS_AHEAD = 30;

// A day that is always in the future, so the example never shows the expiry
// warning by itself.
function daysFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Stands in for the system calendar where there is none (the Expo example and
// the tests). It records what it was asked and answers with a fixed day, 30
// days from today unless told otherwise (`null` means the user cancelled).
export function createFakeDatePicker(
  answer: string | null = daysFromToday(DAYS_AHEAD)
): DatePicker & { requests: DatePickRequest[] } {
  const requests: DatePickRequest[] = [];
  return {
    requests,
    pick: async (request = {}) => {
      requests.push(request);
      return answer;
    },
  };
}
