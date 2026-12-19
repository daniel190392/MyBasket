import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toIsoDate } from '../domain/product/expiration';

// The day on the device, as `YYYY-MM-DD`. It is read again when the app comes
// back to the front, which may be after midnight; a screen left open does not
// move products between the lists by itself.
export function useToday(): string {
  const [today, setToday] = useState(() => toIsoDate(new Date()));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(toIsoDate(new Date()));
    });
    return () => subscription.remove();
  }, []);

  return today;
}
