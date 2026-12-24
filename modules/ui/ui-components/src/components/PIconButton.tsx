import React from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  StyleSheet,
  GestureResponderEvent,
} from 'react-native';

import {
  colors,
  borderRadius,
  iconButtonSize,
  iconSize,
  opacity,
} from '../theme';
import { IconName } from './iconShapes';
import { PIcon } from './PIcon';

export interface PIconButtonProps extends Omit<
  TouchableOpacityProps,
  'children' | 'disabled' | 'accessibilityLabel'
> {
  icon: IconName;
  onPress: (event: GestureResponderEvent) => void;
  // Required because the button has no visible text for screen readers.
  accessibilityLabel: string;
  isDisabled?: boolean;
  // For a button that turns something on and off, like a star: the icon is
  // filled and tinted when on, only outlined when off, and the state is read
  // by screen readers. It replaces the background of the variant.
  isSelected?: boolean;
  // `destructive` is for an action that removes something, like the trash.
  // `plain` has no background: for a button that sits inside another control,
  // like the eye of a password field.
  variant?: 'default' | 'destructive' | 'plain';
}

const VARIANT_COLORS = {
  default: { icon: colors.primaryText, background: colors.softHighlight },
  destructive: { icon: colors.error, background: colors.dangerSurface },
  plain: { icon: colors.primaryText, background: 'transparent' },
} as const;

export function PIconButton({
  icon,
  onPress,
  accessibilityLabel,
  isDisabled = false,
  isSelected,
  variant = 'default',
  style,
  ...rest
}: PIconButtonProps) {
  const variantColors = VARIANT_COLORS[variant];
  return (
    <TouchableOpacity
      activeOpacity={opacity.pressedLight}
      accessibilityRole="button"
      {...rest}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{
        disabled: isDisabled,
        ...(isSelected !== undefined && { selected: isSelected }),
      }}
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.base,
        { backgroundColor: variantColors.background },
        isSelected === false && styles.off,
        isDisabled && styles.disabledContainer,
        style,
      ]}
    >
      <PIcon
        name={icon}
        size={iconSize.lg}
        color={variantColors.icon}
        filled={isSelected}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    width: iconButtonSize,
    height: iconButtonSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
  },
  off: {
    backgroundColor: 'transparent',
  },
  disabledContainer: {
    opacity: opacity.disabled,
  },
});
