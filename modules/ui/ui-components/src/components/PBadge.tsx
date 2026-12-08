import React from 'react';
import { View, Text, StyleSheet, ViewProps } from 'react-native';

import {
  borderRadius,
  borderWidth,
  colors,
  iconSize,
  spacing,
  typography,
} from '../theme';
import { PIcon } from './PIcon';

import type { IconName } from './iconShapes';

export type BadgeVariant = 'danger' | 'warning' | 'neutral';

// The variants differ in weight, not only in hue: a dark fill, a light one
// with a border and a gray one. The border is always there so all measure the
// same.
const VARIANT_COLORS: Record<
  BadgeVariant,
  { surface: string; border: string; text: string }
> = {
  danger: {
    surface: colors.statusExpiredSurface,
    border: colors.statusExpiredSurface,
    text: colors.statusExpiredText,
  },
  warning: {
    surface: colors.statusSoonSurface,
    border: colors.statusSoonBorder,
    text: colors.statusSoonText,
  },
  neutral: {
    surface: colors.statusOkSurface,
    border: colors.statusOkSurface,
    text: colors.statusOkText,
  },
};

export interface PBadgeProps extends ViewProps {
  title: string;
  variant?: BadgeVariant;
  /** Decorative: the title must say everything on its own. */
  icon?: IconName;
}

export function PBadge({
  title,
  variant = 'neutral',
  icon,
  style,
  ...rest
}: PBadgeProps) {
  const { surface, border, text } = VARIANT_COLORS[variant];

  return (
    <View
      {...rest}
      style={[
        styles.badge,
        { backgroundColor: surface, borderColor: border },
        style,
      ]}
    >
      {icon && <PIcon name={icon} size={iconSize.sm} color={text} />}
      <Text style={[styles.badgeText, { color: text }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    borderWidth: borderWidth.thin,
    alignSelf: 'flex-start',
  },
  badgeText: {
    flexShrink: 1,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    textTransform: 'uppercase',
  },
});
