import NativeDatePicker from './NativeDatePicker';

import type { DatePicker } from './DatePicker';

export type { DatePicker, PickDateOptions } from './DatePicker';

export const datePicker: DatePicker = {
  pick: ({ initialDate, maxDate } = {}) =>
    NativeDatePicker.pick(initialDate ?? null, maxDate ?? null),
};
