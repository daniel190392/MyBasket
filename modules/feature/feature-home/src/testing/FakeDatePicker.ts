import type { DatePicker, DatePickRequest } from '../ports/DatePicker';

// Stands in for the system calendar where there is none (the Expo example and
// the tests). It records what it was asked and answers with a fixed day.
export function createFakeDatePicker(answer: string | null = '2027-03-15'): DatePicker & {
  requests: DatePickRequest[];
} {
  const requests: DatePickRequest[] = [];
  return {
    requests,
    pick: async (request = {}) => {
      requests.push(request);
      return answer;
    },
  };
}
