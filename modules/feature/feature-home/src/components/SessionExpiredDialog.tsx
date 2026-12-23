import React from 'react';
import { PDialog } from 'ui-components';

import { sessionExpiredStrings } from '../screens/strings';

interface SessionExpiredDialogProps {
  isVisible: boolean;
  onSignInPress: () => void;
}

// An invalid session cannot be fixed by retrying, so the notice has a single
// action and tapping outside or going back does nothing.
export function SessionExpiredDialog({
  isVisible,
  onSignInPress,
}: SessionExpiredDialogProps) {
  return (
    <PDialog
      variant="notify"
      isVisible={isVisible}
      icon="lock"
      title={sessionExpiredStrings.title}
      message={sessionExpiredStrings.message}
      actionLabel={sessionExpiredStrings.signIn}
      onActionPress={onSignInPress}
    />
  );
}
