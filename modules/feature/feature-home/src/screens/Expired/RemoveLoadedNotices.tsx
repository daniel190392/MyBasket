import React from 'react';
import { PBanner, PDialog } from 'ui-components';

import { SubmitErrorDialog } from '../../components/SubmitErrorDialog';
import { expiredStrings, removeLoadedStrings } from '../strings';

import type { useRemoveLoadedExpired } from './useRemoveLoadedExpired';

type RemoveLoadedNoticesProps = {
  removal: ReturnType<typeof useRemoveLoadedExpired>;
};

// What "Eliminar productos" shows: the progress is a banner above the list,
// the confirmation and, when it stops, the error are dialogs.
export function RemoveLoadedBanner({ removal }: RemoveLoadedNoticesProps) {
  const { phase } = removal;
  if (phase.step === 'removing') {
    return (
      <PBanner
        variant="warning"
        icon="clock"
        message={removeLoadedStrings.progress(phase.removed, phase.total)}
      />
    );
  }
  return null;
}

export function RemoveLoadedDialog({ removal }: RemoveLoadedNoticesProps) {
  const { phase } = removal;
  const confirming = phase.step === 'confirming' ? phase : null;
  const count = confirming?.productIds.length ?? 0;
  const { failure } = removal;
  return (
    <>
      <SubmitErrorDialog
        errorCode={failure?.code ?? null}
        detail={removeLoadedStrings.failureDetail(
          failure?.removed ?? 0,
          failure?.total ?? 0
        )}
        onRetryPress={removal.retry}
        onCancelPress={removal.dismissFailure}
      />
      <PDialog
        isVisible={confirming !== null}
        variant="destructive"
        title={removeLoadedStrings.confirmTitle}
        message={removeLoadedStrings.confirmMessage(
          count,
          confirming?.hasMorePages ?? false
        )}
        safeLabel={expiredStrings.cancel}
        onSafePress={removal.cancel}
        actionLabel={removeLoadedStrings.confirmAction(count)}
        onActionPress={removal.confirm}
      />
    </>
  );
}
