import { useState } from 'react';

import { useAuth } from '../application/useAuth';
import { isAuthError } from '../domain/errors';
import { validateCredentials } from '../domain/validation';

import type { AuthErrorCode } from '../domain/errors';
import type { CredentialsFieldErrors } from '../domain/validation';

export const useLoginForm = (
  onConfirmationRequired: (email: string) => void,
  initialEmail = ''
) => {
  const { signIn } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<CredentialsFieldErrors>({});
  const [submitErrorCode, setSubmitErrorCode] = useState<AuthErrorCode | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Unlike `submitErrorCode`, it is not cleared by the next attempt.
  const [hasSignInFailed, setHasSignInFailed] = useState(false);

  const dismissSubmitError = () => setSubmitErrorCode(null);

  const submit = async () => {
    const errors = validateCredentials({ email, password });
    setFieldErrors(errors);
    setSubmitErrorCode(null);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await signIn({ email: email.trim(), password });
    } catch (error) {
      if (isAuthError(error) && error.code === 'user-not-confirmed') {
        onConfirmationRequired(email.trim());
        return;
      }
      setHasSignInFailed(true);
      setSubmitErrorCode(isAuthError(error) ? error.code : 'unknown');
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    fieldErrors,
    submitErrorCode,
    dismissSubmitError,
    hasSignInFailed,
    isSubmitting,
    submit,
  };
};
