import { useEffect, useState } from 'react';

import { useAuth } from '../application/useAuth';
import { isAuthError } from '../domain/errors';
import { validateResetPassword } from '../domain/validation';

import { isDialogError } from './submitErrorKind';

import type { AuthErrorCode } from '../domain/errors';
import type { ResetPasswordFieldErrors } from '../domain/validation';

// Starts when the screen opens because the first code was just sent.
const RESEND_COOLDOWN_SECONDS = 30;
const COUNTDOWN_TICK_MS = 1000;

export const useResetPasswordForm = (
  email: string,
  onPasswordReset: () => void
) => {
  const { confirmPasswordRecovery, requestPasswordRecovery } = useAuth();
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ResetPasswordFieldErrors>({});
  const [submitErrorCode, setSubmitErrorCode] = useState<AuthErrorCode | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  // What the error dialog retries: the submit, or sending the code again.
  const [failedAction, setFailedAction] = useState<'submit' | 'resend'>(
    'submit'
  );
  const [isResending, setIsResending] = useState(false);
  const [isCodeResent, setIsCodeResent] = useState(false);
  const [resendSecondsLeft, setResendSecondsLeft] = useState(
    RESEND_COOLDOWN_SECONDS
  );

  useEffect(() => {
    if (resendSecondsLeft === 0) return;
    const timeout = setTimeout(
      () => setResendSecondsLeft((seconds) => seconds - 1),
      COUNTDOWN_TICK_MS
    );
    return () => clearTimeout(timeout);
  }, [resendSecondsLeft]);

  const canResend = resendSecondsLeft === 0 && !isResending;

  const dismissSubmitError = () => setSubmitErrorCode(null);

  const submit = async () => {
    if (isSubmitting) return;
    const errors = validateResetPassword({
      code,
      newPassword,
      confirmPassword,
    });
    setFieldErrors(errors);
    setSubmitErrorCode(null);
    setIsCodeResent(false);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    setFailedAction('submit');
    try {
      await confirmPasswordRecovery({
        email,
        code: code.trim(),
        newPassword,
      });
      onPasswordReset();
    } catch (error) {
      setSubmitErrorCode(isAuthError(error) ? error.code : 'unknown');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resend = async () => {
    if (!canResend) return;

    setSubmitErrorCode(null);
    setIsCodeResent(false);
    setIsResending(true);
    setFailedAction('resend');
    // Restarted even if the request fails: the backend throttles resends too.
    setResendSecondsLeft(RESEND_COOLDOWN_SECONDS);
    try {
      await requestPasswordRecovery(email);
      setIsCodeResent(true);
    } catch (error) {
      const code = isAuthError(error) ? error.code : 'unknown';
      // A failure the dialog shows can be retried at once: the code was not
      // throttled, it never arrived.
      if (isDialogError(code)) setResendSecondsLeft(0);
      setSubmitErrorCode(code);
    } finally {
      setIsResending(false);
    }
  };

  return {
    code,
    setCode,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    fieldErrors,
    submitErrorCode,
    dismissSubmitError,
    retryFailedAction: () => (failedAction === 'resend' ? resend() : submit()),
    isSubmitting,
    isCodeResent,
    resendSecondsLeft,
    canResend,
    submit,
    resend,
  };
};
