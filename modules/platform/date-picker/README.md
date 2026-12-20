# date-picker

Native calendar for React Native. It opens the platform date dialog and gives back the chosen day. Today only Android is implemented (`DatePickerDialog` from the framework, no third-party library); iOS arrives with `host-ios`.

It is a **native module** (TurboModule): TypeScript on the React Native side, Kotlin on the Android side. It has no example app, so it is verified through a host (see [Testing](#testing)).

## Usage

```ts
import { datePicker } from 'date-picker';

const day = await datePicker.pick({
  initialDate: '2026-12-19', // optional, today when omitted
  maxDate: '2036-12-19', // optional, no limit when omitted
});
// '2026-12-24' when the user chooses a day, null when the user cancels
```

- Past dates can always be chosen. `maxDate` is the last day that can be chosen, inclusive.
- Dates are `YYYY-MM-DD` text in both directions, never timestamps. A calendar day has no time zone, and a timestamp would move it across midnight.
- The dialog is always in **Spanish**, whatever the language of the phone (decision of the user, 2026-12-19). The calendar and the buttons take it from a context with the Spanish locale; the header also needs the configuration change dispatched to the picker, because it reads the language of the process.
- Pass a consistent pair: an `initialDate` after `maxDate`, or before 1900 (the floor of the framework dialog), was not checked, and the day returned could differ from the one asked.
- Days are always Gregorian, also on phones set to another calendar (Buddhist, Japanese): the module does not use the calendar of the phone.

## How a call ends

Every call ends, in one of three ways:

| Result | When |
|---|---|
| The day (`'2026-12-24'`) | The user confirms |
| `null` | The user cancels, presses back, taps outside, or the screen is destroyed (for example by rotating) with the dialog open |
| Rejection | `invalid-date`: an option is not a real date (`2026-02-31`). `no-activity`: there is no screen to show the dialog on, or it could not be shown. `already-open`: a calendar is already showing |

At most one dialog exists. A second call while one is open (a double tap) is rejected with `already-open`, so the caller can ignore that code. The first call is not affected.

## How it is built

```
src/
  NativeDatePicker.ts   The contract (Spec) and the lookup of the native module
  DatePicker.ts         The public interface and its options
  index.ts              Exports `datePicker`, which turns the options into the contract
android/
  build.gradle
  src/main/java/com/mybasket/datepicker/
    DatePickerModule.kt   Implements the contract; owns the single open dialog
    CalendarDay.kt        Day without time zone: parse, format, end of day in milliseconds
    DatePickerPackage.kt  Registers the module with React Native
```

**The dismiss listener is the only exit.** Confirm, cancel, back, a tap outside and `dismiss()` all end in the dialog's `OnDismissListener`, which frees the slot and resolves the promise once. That is why no path leaves a call waiting.

**The screen going away.** The module listens to the host lifecycle and closes the dialog in `onHostDestroy`, which already runs on the UI thread. Closing it on a posted message instead let the window outlive its Activity (`WindowLeaked` in the log).

**Time zones.** The dialog gives year, month and day, and the module formats them directly (with a fixed locale, so the digits never change). The only conversion to milliseconds is `maxDate`, which becomes the last millisecond of that day in the device time zone, so the whole day stays selectable.

## Linking it to a host

Add `"date-picker": "^1.0.0"` to the host `package.json` and run `npm install` at the repo root. No Gradle change is needed: autolinking finds the `android/` folder. `feature-home` does not import this package; it declares a `DatePicker` port and the host connects both (`HomeRoot` passes `datePicker` to `HomeNavigator`).

## Testing

There is no example app, because the module needs the native runtime, and no automated native tests. It was checked on the Pixel_7 emulator (Android 13) through the host, with temporary calls from `index.js` that were not committed:

- Opens on `initialDate` (March 15, 2026) and on today when omitted; confirming day 20 resolves `2026-03-20`.
- With `maxDate` six days ahead, that day can be chosen and the next ones are disabled.
- Cancel resolves `null`. Rotating the phone with the dialog open resolves `null`, leaves no dialog and no `WindowLeaked`.
- A second call while one is open is rejected with `already-open`; `2026-02-31` is rejected with `invalid-date`.

Not checked: a phone set to a non-Gregorian calendar (the code uses `GregorianCalendar` for that), a phone whose language is not Spanish, TalkBack, `no-activity`, other Android versions and the end of `maxDate` in a time zone far from UTC.

After changing any TypeScript here, run `npm run build` in this module and restart Metro with `--reset-cache`, because the host consumes `lib/`.

## Changing it

- **Add an option:** declare it in `Spec`, in `DatePicker` and in `index.ts`, then use it in `DatePickerModule`. The host build fails until the abstract method matches.
- **Add iOS:** add an `ios/` folder and a podspec with the same method, the same `YYYY-MM-DD` text and the same three outcomes.
