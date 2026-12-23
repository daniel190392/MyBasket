export type DialogVariant = 'destructive' | 'confirm' | 'notify';

export interface DialogButton {
  key: 'safe' | 'action';
  title: string;
  onPress: () => void;
  variant: 'primary' | 'secondary' | 'destructive';
}

interface DecisionActions {
  variant: 'destructive' | 'confirm';
  safeLabel: string;
  onSafePress: () => void;
  actionLabel: string;
  onActionPress: () => void;
}

// A notice has no safe action: what it reports cannot be fixed by retrying.
interface NotifyActions {
  variant: 'notify';
  safeLabel?: never;
  onSafePress?: never;
  actionLabel: string;
  onActionPress: () => void;
}

export type DialogActions = DecisionActions | NotifyActions;

const DO_NOTHING = () => undefined;

// What tapping outside and the Android back button do. A notice ignores both:
// it closes only through its one button.
export function dismissAction(actions: DialogActions): () => void {
  return actions.variant === 'notify' ? DO_NOTHING : actions.onSafePress;
}

// The buttons from top to bottom. The safe action (the one that changes
// nothing) leads a destructive dialog; the confirmed action leads a confirm
// one; a notice has only its action. The order is also the reading order of
// the screen reader.
export function dialogButtons(actions: DialogActions): DialogButton[] {
  if (actions.variant === 'notify') {
    return [
      {
        key: 'action',
        title: actions.actionLabel,
        onPress: actions.onActionPress,
        variant: 'primary',
      },
    ];
  }
  const { variant, safeLabel, onSafePress, actionLabel, onActionPress } =
    actions;
  if (variant === 'destructive') {
    return [
      {
        key: 'safe',
        title: safeLabel,
        onPress: onSafePress,
        variant: 'primary',
      },
      {
        key: 'action',
        title: actionLabel,
        onPress: onActionPress,
        variant: 'destructive',
      },
    ];
  }
  return [
    {
      key: 'action',
      title: actionLabel,
      onPress: onActionPress,
      variant: 'primary',
    },
    {
      key: 'safe',
      title: safeLabel,
      onPress: onSafePress,
      variant: 'secondary',
    },
  ];
}
