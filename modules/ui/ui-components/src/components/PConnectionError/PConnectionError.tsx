import React from 'react';

import { PDialog } from '../PDialog/PDialog';
import { PErrorState } from '../PErrorState/PErrorState';
import { connectionErrorCopy } from './connectionErrorCopy';

import type { StyleProp, ViewStyle } from 'react-native';

interface PConnectionErrorShared {
  /** What happened to what the user was doing. Written by the screen. */
  detail?: string;
  onRetryPress: () => void;
}

interface DialogProps extends PConnectionErrorShared {
  variant: 'dialog';
  isVisible: boolean;
  /** Also run by tapping outside and by going back. */
  onCancelPress: () => void;
}

interface NoticeProps extends PConnectionErrorShared {
  variant: 'notice';
  /** A retry is running: the button shows its loading state. */
  isRetrying?: boolean;
  style?: StyleProp<ViewStyle>;
}

// The title, message and icon are not props on purpose: changing them is a
// change for every screen, so it is done in `connectionErrorCopy`.
export type PConnectionErrorProps = DialogProps | NoticeProps;

const RETRY_LABEL = 'Reintentar';
const CANCEL_LABEL = 'Cancelar';

// "No connection", the same everywhere. As a dialog when a submit fails; as a
// notice when a list could not load and there is nothing to show.
export function PConnectionError(props: PConnectionErrorProps) {
  const { title, message, icon } = connectionErrorCopy;

  if (props.variant === 'dialog') {
    return (
      <PDialog
        variant="confirm"
        isVisible={props.isVisible}
        icon={icon}
        title={title}
        message={message}
        detail={props.detail}
        actionLabel={RETRY_LABEL}
        onActionPress={props.onRetryPress}
        safeLabel={CANCEL_LABEL}
        onSafePress={props.onCancelPress}
      />
    );
  }

  return (
    <PErrorState
      icon={icon}
      title={title}
      message={props.detail ? `${message} ${props.detail}` : message}
      actionLabel={RETRY_LABEL}
      onActionPress={props.onRetryPress}
      isActionLoading={props.isRetrying}
      style={props.style}
    />
  );
}
