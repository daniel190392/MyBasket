import React, { forwardRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  borderRadius,
  borderWidth,
  colors,
  controlHeight,
  iconSize,
  opacity,
  spacing,
  textPresets,
} from '../theme';
import { PIcon } from './PIcon';

import type { PressableProps, ViewStyle } from 'react-native';
import type { IconName } from './iconShapes';

export interface PSelectFieldProps
  extends Omit<PressableProps, 'style' | 'children' | 'disabled'> {
  label: string;
  /** There is always a value: the field has no empty state. */
  value: string;
  icon?: IconName;
  onPress: () => void;
  isDisabled?: boolean;
  containerStyle?: ViewStyle;
}

// Looks like a `PInput` but is not typed into: pressing it asks the owner to
// open whatever changes the value. It knows nothing about the options.
export const PSelectField = forwardRef<View, PSelectFieldProps>(
  function PSelectField(
    {
      label,
      value,
      icon,
      isDisabled = false,
      containerStyle,
      accessibilityLabel,
      ...rest
    },
    ref
  ) {
    return (
      <View style={containerStyle}>
        {/* The box carries the label in its accessible name. */}
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={styles.label}
        >
          {label}
        </Text>
        <Pressable
          {...rest}
          ref={ref}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? `${label}, ${value}`}
          accessibilityState={{ disabled: isDisabled }}
          disabled={isDisabled}
          style={({ pressed }) => [
            styles.box,
            isDisabled && styles.disabledBox,
            pressed && styles.pressed,
          ]}
        >
          {icon && (
            <PIcon name={icon} size={iconSize.md} color={colors.primaryText} />
          )}
          <Text style={[styles.value, isDisabled && styles.disabledText]}>
            {value}
          </Text>
          <PIcon
            name="chevronDown"
            size={iconSize.md}
            color={colors.textSecondary}
          />
        </Pressable>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  label: {
    ...textPresets.label,
    marginBottom: spacing.xs,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: controlHeight.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.medium,
    borderColor: colors.primaryText,
    backgroundColor: colors.surfaceInput,
  },
  disabledBox: {
    borderWidth: borderWidth.thin,
    borderColor: colors.borderDisabled,
    backgroundColor: colors.backgroundDisabled,
    opacity: opacity.disabled,
  },
  pressed: {
    opacity: opacity.pressed,
  },
  value: {
    ...textPresets.body,
    flex: 1,
  },
  disabledText: {
    color: colors.textDisabled,
  },
});
