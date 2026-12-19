export type DialogVariant = 'destructive' | 'confirm';

export interface DialogButton {
  key: 'safe' | 'action';
  title: string;
  onPress: () => void;
  variant: 'primary' | 'secondary' | 'destructive';
}

interface DialogActions {
  variant: DialogVariant;
  safeLabel: string;
  onSafePress: () => void;
  actionLabel: string;
  onActionPress: () => void;
}

// The buttons from top to bottom. The safe action (the one that changes
// nothing) leads a destructive dialog; the confirmed action leads a confirm
// one. The order is also the reading order of the screen reader.
export function dialogButtons({
  variant,
  safeLabel,
  onSafePress,
  actionLabel,
  onActionPress,
}: DialogActions): DialogButton[] {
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
