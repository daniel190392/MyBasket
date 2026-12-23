import {
  loginStrings,
  recoveryStrings,
  registerStrings,
  confirmationStrings,
  resetPasswordStrings,
} from '../strings';
import { inlineErrorCode, isDialogError } from '../submitErrorKind';

import type { AuthErrorCode } from '../../domain/errors';

const DATA_ERRORS: AuthErrorCode[] = [
  'invalid-credentials',
  'user-not-confirmed',
  'session-expired',
  'email-already-in-use',
  'weak-password',
  'invalid-request',
  'invalid-code',
  'expired-code',
  'too-many-requests',
];

describe('which failed submits open a dialog', () => {
  it('opens the connection dialog for network and the server one for unknown', () => {
    expect(isDialogError('network')).toBe(true);
    expect(isDialogError('unknown')).toBe(true);
  });

  it.each(DATA_ERRORS)('keeps %s as text on the screen', (code) => {
    expect(isDialogError(code)).toBe(false);
    expect(inlineErrorCode(code)).toBe(code);
  });

  it('shows no text for a dialog error or for no error', () => {
    expect(inlineErrorCode('network')).toBeNull();
    expect(inlineErrorCode('unknown')).toBeNull();
    expect(inlineErrorCode(null)).toBeNull();
  });

  it.each([
    ['login', loginStrings.submitErrors],
    ['register', registerStrings.submitErrors],
    ['confirmation', confirmationStrings.submitErrors],
    ['recovery', recoveryStrings.submitErrors],
    ['reset password', resetPasswordStrings.submitErrors],
  ])('has no connection text of its own on the %s screen', (_screen, texts) => {
    expect(Object.keys(texts)).not.toContain('network');
    expect(Object.keys(texts)).not.toContain('unknown');
    expect(Object.keys(texts).sort()).toEqual([...DATA_ERRORS].sort());
  });
});
