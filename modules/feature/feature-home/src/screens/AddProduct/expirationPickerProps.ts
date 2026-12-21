import { addProductStrings } from '../strings';

import type { PickerRequest } from 'ui-components';
import type { DatePicker } from '../../ports/DatePicker';

// Both props together or none, as the date field asks.
type PickerProps =
  | {
      openPicker: (request: PickerRequest) => Promise<string | null>;
      pickerAccessibilityLabel: string;
    }
  | { openPicker?: undefined; pickerAccessibilityLabel?: undefined };

// Connects the date field to the calendar port. Without a calendar the field
// has no icon and the date is only typed.
export function expirationPickerProps(datePicker?: DatePicker): PickerProps {
  if (!datePicker) return {};
  return {
    openPicker: ({ initialDate, maxDate }) =>
      datePicker.pick({ initialDate: initialDate ?? undefined, maxDate }),
    pickerAccessibilityLabel: addProductStrings.expirationPickerLabel,
  };
}
