import React, { useRef } from 'react';
import { PConnectionError, PDialog } from 'ui-components';

import { submitErrorStrings } from '../screens/strings';

import type { ProductErrorCode } from '../domain/repository/ProductRepositoryError';

// What the dialog answers to. The expired session has its own dialog, and a
// product that is gone is a toast, so neither opens this one.
export function opensSubmitErrorDialog(code: ProductErrorCode | null): boolean {
  return code !== null && code !== 'unauthorized' && code !== 'not-found';
}

type SubmitErrorDialogProps = {
  // Why the last submit failed; `null` when it did not.
  errorCode: ProductErrorCode | null;
  // What happened to what the user was doing: the second sentence.
  detail: string;
  // Repeats the action. Never runs by itself.
  onRetryPress: () => void;
  // Also what tapping outside and going back do.
  onCancelPress: () => void;
};

// A failed submit, as a dialog: the connection one has the identity every
// screen shares, any other cause is "Algo ha fallado".
export function SubmitErrorDialog({
  errorCode,
  detail,
  onRetryPress,
  onCancelPress,
}: SubmitErrorDialogProps) {
  const isVisible = opensSubmitErrorDialog(errorCode);
  // Kept while the dialog fades out, so it does not change its words on the
  // way out.
  const shownCode = useRef<ProductErrorCode>('unknown');
  if (isVisible && errorCode) shownCode.current = errorCode;

  if (shownCode.current === 'offline') {
    return (
      <PConnectionError
        variant="dialog"
        isVisible={isVisible}
        detail={detail}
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
      title={submitErrorStrings.serverTitle}
      message={submitErrorStrings.serverMessage}
      detail={detail}
      safeLabel={submitErrorStrings.cancel}
      onSafePress={onCancelPress}
      actionLabel={submitErrorStrings.retry}
      onActionPress={onRetryPress}
    />
  );
}
