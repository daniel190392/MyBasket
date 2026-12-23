import React, { useRef } from 'react';
import { PConnectionError, PDialog } from 'ui-components';

import { authErrorDialogStrings } from './strings';
import { isDialogError } from './submitErrorKind';

import type { AuthErrorCode } from '../domain/errors';

type AuthSubmitErrorDialogProps = {
  // Why the last submit failed; `null` when it did not.
  errorCode: AuthErrorCode | null;
  // Repeats the submit. Never runs by itself.
  onRetryPress: () => void;
  // Also what tapping outside and going back do.
  onCancelPress: () => void;
};

// A failed submit that is not about the data: "Sin conexión" with the identity
// every screen shares, or "Algo ha fallado". What was typed stays.
export function AuthSubmitErrorDialog({
  errorCode,
  onRetryPress,
  onCancelPress,
}: AuthSubmitErrorDialogProps) {
  const isVisible = isDialogError(errorCode);
  // Kept while the dialog fades out, so it does not change its words on the way.
  const shownCode = useRef<AuthErrorCode>('unknown');
  if (errorCode !== null && isVisible) shownCode.current = errorCode;

  if (shownCode.current === 'network') {
    return (
      <PConnectionError
        variant="dialog"
        isVisible={isVisible}
        detail={authErrorDialogStrings.detail}
        onRetryPress={onRetryPress}
        onCancelPress={onCancelPress}
      />
    );
  }
  return (
    <PDialog
      variant="confirm"
      isVisible={isVisible}
      icon="alertTriangle"
      title={authErrorDialogStrings.serverTitle}
      message={authErrorDialogStrings.serverMessage}
      detail={authErrorDialogStrings.detail}
      safeLabel={authErrorDialogStrings.cancel}
      onSafePress={onCancelPress}
      actionLabel={authErrorDialogStrings.retry}
      onActionPress={onRetryPress}
    />
  );
}
