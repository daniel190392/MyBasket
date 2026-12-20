export type DatePickRequest = {
  // Day the calendar opens on, `YYYY-MM-DD`. Today when omitted.
  initialDate?: string;
  // Last day that can be chosen, `YYYY-MM-DD`.
  maxDate?: string;
};

// Port for the system calendar: only the capability. `pick` resolves the chosen
// day as `YYYY-MM-DD`, or `null` when the user cancels, and rejects when the
// calendar cannot be shown. The feature never imports the platform module.
export type DatePicker = {
  pick: (request?: DatePickRequest) => Promise<string | null>;
};
