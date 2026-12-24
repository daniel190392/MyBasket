import React, { forwardRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  PIcon,
  borderRadius,
  borderWidth,
  colors,
  controlHeight,
  iconSize,
  opacity,
  spacing,
  textPresets,
} from 'ui-components';

import { addProductStrings } from '../strings';

type DetailRowProps = {
  label: string;
  // Empty: the row offers to add it.
  value: string | null;
  onPress: () => void;
  isFirst?: boolean;
};

export const DetailRow = forwardRef<View, DetailRowProps>(function DetailRow(
  { label, value, onPress, isFirst = false },
  ref
) {
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value ?? addProductStrings.detailEmpty}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !isFirst && styles.separated,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.label}>{label}</Text>
      <View style={styles.trailing}>
        {value === null ? (
          <>
            <PIcon name="plus" size={iconSize.sm} color={colors.primaryText} />
            <Text style={styles.add}>{addProductStrings.detailAdd}</Text>
          </>
        ) : (
          <>
            <Text style={styles.value}>{value}</Text>
            <PIcon
              name="chevronRight"
              size={iconSize.md}
              color={colors.textSecondary}
            />
          </>
        )}
      </View>
    </Pressable>
  );
});

// The optional data of a product: always both rows, each opening its panel.
export function DetailsTable({ children }: { children: React.ReactNode }) {
  return (
    <View>
      <Text accessibilityRole="header" style={styles.heading}>
        {addProductStrings.detailsTitle}
      </Text>
      <View style={styles.table}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    ...textPresets.label,
    marginBottom: spacing.xs,
  },
  table: {
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: controlHeight.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  separated: {
    borderTopWidth: borderWidth.thin,
    borderTopColor: colors.border,
  },
  pressed: {
    opacity: opacity.pressed,
  },
  label: {
    ...textPresets.label,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: spacing.xs,
  },
  add: {
    ...textPresets.body,
    color: colors.primaryText,
  },
  value: {
    ...textPresets.body,
    flexShrink: 1,
  },
});
