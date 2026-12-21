import React from 'react';
import { PBanner, PDialog } from 'ui-components';

import {
  expiredStrings,
  removeLoadedErrorMessage,
  removeLoadedStrings,
} from '../strings';

import type { useRemoveLoadedExpired } from './useRemoveLoadedExpired';

type RemoveLoadedNoticesProps = {
  removal: ReturnType<typeof useRemoveLoadedExpired>;
};

// What "Eliminar productos" shows: the confirmation, how far it got and, when
// it stops, why. The progress and the failure are banners above the list.
export function RemoveLoadedBanner({ removal }: RemoveLoadedNoticesProps) {
  const { phase, failure } = removal;
  if (phase.step === 'removing') {
    return (
      <PBanner
        variant="warning"
        icon="clock"
        message={removeLoadedStrings.progress(phase.removed, phase.total)}
      />
    );
  }
  if (failure) {
    return (
      <PBanner
        variant="danger"
        icon="alertTriangle"
        message={removeLoadedErrorMessage(
          failure.code,
          failure.removed,
          failure.total
        )}
      />
    );
  }
  return null;
}

export function RemoveLoadedDialog({ removal }: RemoveLoadedNoticesProps) {
  const { phase } = removal;
  const confirming = phase.step === 'confirming' ? phase : null;
  const count = confirming?.productIds.length ?? 0;
  return (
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
  );
}
