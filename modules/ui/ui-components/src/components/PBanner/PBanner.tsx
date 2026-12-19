import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewProps,
} from 'react-native';

import {
  borderRadius,
  borderWidth,
  colors,
  iconButtonSize,
  iconSize,
  opacity,
  spacing,
  textPresets,
  typography,
} from '../../theme';
import { IconName } from '../iconShapes';
import { PIcon } from '../PIcon';
import { shouldAnnounce } from './shouldAnnounce';

export type BannerVariant = 'warning' | 'danger';

export interface PBannerProps extends Omit<ViewProps, 'children'> {
  /** Only decides the colors. */
  variant: BannerVariant;
  /** Says what is happening without depending on the color. */
  icon: IconName;
  message: string;
  /** Both or none: without them there is no button. */
  actionLabel?: string;
  onActionPress?: () => void;
  /** A retry is running: the label gives way to an indicator. */
  isActionLoading?: boolean;
}

const VARIANT_COLORS = {
  danger: {
    surface: colors.dangerSurface,
    border: colors.dangerBorder,
    text: colors.dangerText,
  },
  warning: {
    surface: colors.warningSurface,
    border: colors.warningBorder,
    text: colors.warningText,
  },
} as const;

// A box with an icon and a message that warns about what the user is looking
// at, with an optional action. It has no close button and no timer: it goes
// away when its owner stops rendering it, and it sets no outer margin.
export function PBanner({
  variant,
  icon,
  message,
  actionLabel,
  onActionPress,
  isActionLoading = false,
  style,
  ...rest
}: PBannerProps) {
  const variantColors = VARIANT_COLORS[variant];
  const hasAction = actionLabel !== undefined && onActionPress !== undefined;

  const lastAnnounced = useRef<{
    message: string;
    isActionLoading: boolean;
  } | null>(null);
  useEffect(() => {
    const current = { message, isActionLoading };
    if (shouldAnnounce(lastAnnounced.current, current)) {
      AccessibilityInfo.announceForAccessibility(message);
    }
    lastAnnounced.current = current;
  }, [message, isActionLoading]);

  return (
    <View
      {...rest}
      style={[
        styles.container,
        {
          backgroundColor: variantColors.surface,
          borderColor: variantColors.border,
        },
        style,
      ]}
    >
      {/* Decorative: the message has to make sense on its own. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <PIcon name={icon} size={iconSize.md} color={variantColors.border} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.message, { color: variantColors.text }]}>
          {message}
        </Text>
        {hasAction && (
          <TouchableOpacity
            accessibilityRole="button"
            // Keeps the name while the indicator replaces the label.
            accessibilityLabel={actionLabel}
            accessibilityState={{ busy: isActionLoading }}
            activeOpacity={opacity.pressed}
            disabled={isActionLoading}
            onPress={onActionPress}
            style={styles.action}
          >
            {isActionLoading ? (
              <ActivityIndicator color={variantColors.text} />
            ) : (
              <Text style={[styles.actionLabel, { color: variantColors.text }]}>
                {actionLabel}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
    borderWidth: borderWidth.thin,
  },
  body: {
    flex: 1,
  },
  // As tall as the icon, so a one-line message lines up with it.
  message: {
    ...textPresets.caption,
    minHeight: iconSize.md,
    textAlignVertical: 'center',
  },
  action: {
    minHeight: iconButtonSize,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  actionLabel: {
    ...textPresets.caption,
    fontWeight: typography.weights.bold,
    textDecorationLine: 'underline',
  },
});
