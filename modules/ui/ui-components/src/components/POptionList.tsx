import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  borderRadius,
  borderWidth,
  colors,
  controlHeight,
  iconSize,
  spacing,
  textPresets,
  typography,
} from '../theme';
import { PIcon } from './PIcon';

import type { ViewProps } from 'react-native';
import type { IconName } from './iconShapes';

export interface POption<Value extends string = string> {
  value: Value;
  label: string;
  icon?: IconName;
}

export interface POptionListProps<
  Value extends string = string,
> extends ViewProps {
  options: readonly POption<Value>[];
  /** `null`: none is marked. */
  selectedValue: Value | null;
  /** Also called when the chosen option is pressed again. */
  onSelect: (value: Value) => void;
}

// Single selection. The chosen row has a mark, bold text and a background, so
// it never depends on color alone.
export function POptionList<Value extends string = string>({
  options,
  selectedValue,
  onSelect,
  ...rest
}: POptionListProps<Value>) {
  return (
    <View accessibilityRole="radiogroup" {...rest}>
      {options.map(({ value, label, icon }, index) => {
        const isSelected = value === selectedValue;
        return (
          <React.Fragment key={value}>
            {/* A line of its own: a border on the rounded row would curl. */}
            {index > 0 && <View style={styles.separator} />}
            <Pressable
              accessibilityRole="radio"
              accessibilityLabel={label}
              accessibilityState={{ checked: isSelected }}
              onPress={() => onSelect(value)}
              style={({ pressed }) => [
                styles.row,
                (pressed || isSelected) && styles.highlighted,
              ]}
            >
              {icon && (
                <PIcon
                  name={icon}
                  size={iconSize.md}
                  color={colors.primaryText}
                />
              )}
              <Text style={[styles.label, isSelected && styles.selectedLabel]}>
                {label}
              </Text>
              {isSelected && (
                <PIcon
                  name="check"
                  size={iconSize.md}
                  color={colors.primaryText}
                />
              )}
            </Pressable>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: controlHeight.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  separator: {
    height: borderWidth.thin,
    backgroundColor: colors.border,
  },
  highlighted: {
    backgroundColor: colors.softHighlight,
  },
  label: {
    ...textPresets.body,
    flex: 1,
  },
  selectedLabel: {
    fontWeight: typography.weights.bold,
  },
});
