export type PickDateOptions = {
  /** Day the calendar opens on, `YYYY-MM-DD`. Today when omitted. */
  initialDate?: string;
  /** Last day that can be chosen, `YYYY-MM-DD`. No limit when omitted. */
  maxDate?: string;
};

/**
 * Opens the platform calendar. Past dates can always be chosen.
 *
 * `pick` resolves the chosen day as `YYYY-MM-DD`, or `null` when the user
 * cancels. It rejects with `no-activity` when there is no screen to show the
 * dialog on, `already-open` when a calendar is already showing, and
 * `invalid-date` when an option is not a real date.
 */
export interface DatePicker {
  pick(options?: PickDateOptions): Promise<string | null>;
}
