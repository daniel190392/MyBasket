import { TurboModuleRegistry } from 'react-native';

import type { TurboModule } from 'react-native';

// Codegen reads this file to generate the native base class, so the signatures
// here are the contract the Kotlin (and later Swift) implementation must meet.
// Dates are `YYYY-MM-DD` text, never timestamps: a calendar day has no time
// zone, and a timestamp would move it across midnight.
export interface Spec extends TurboModule {
  pick(initialDate: string | null, maxDate: string | null): Promise<string | null>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('DatePicker');
