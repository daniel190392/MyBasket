import type { AuthErrorCode } from '../domain/errors';

// The codes that open a dialog: the connection is the user's environment and
// `unknown` is what the backend answers when it fails. Any other code is about
// what the user typed, so it stays on the screen next to the form.
export type DialogErrorCode = Extract<AuthErrorCode, 'network' | 'unknown'>;
export type InlineErrorCode = Exclude<AuthErrorCode, DialogErrorCode>;

export const isDialogError = (
  code: AuthErrorCode | null
): code is DialogErrorCode => code === 'network' || code === 'unknown';

// The code the screen shows as text under the form; `null` when there is
// none or when a dialog takes it.
export const inlineErrorCode = (
  code: AuthErrorCode | null
): InlineErrorCode | null =>
  code === null || isDialogError(code) ? null : code;
