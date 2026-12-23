import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, iconSize, spacing, textPresets } from '../../theme';
import { PButton } from '../PButton';
import { PIcon } from '../PIcon';

import type { StyleProp, ViewStyle } from 'react-native';
import type { IconName } from '../iconShapes';

export interface PErrorStateProps {
  /** Says what happened without relying on color. Decorative for the reader. */
  icon: IconName;
  title: string;
  message: string;
  actionLabel: string;
  onActionPress: () => void;
  /** A retry is running: the button shows its loading state. */
  isActionLoading?: boolean;
  style?: StyleProp<ViewStyle>;
}

const ICON_CIRCLE_SIZE = 60;

// Takes the place of content that could not be loaded, when there is nothing
// to show instead. It does not know the domain; for "no connection" use
// `PConnectionError` so the identity is the same everywhere.
export function PErrorState({
  icon,
  title,
  message,
  actionLabel,
  onActionPress,
  isActionLoading = false,
  style,
}: PErrorStateProps) {
  return (
    // An alert region: the reader announces it once, when it appears. It
    // scrolls, so with a large font the button is never cut off.
    <ScrollView
      accessibilityRole="alert"
      style={style}
      contentContainerStyle={styles.content}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.iconCircle}
      >
        <PIcon name={icon} size={iconSize.xl} color={colors.error} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      <PButton
        accessibilityRole="button"
        title={actionLabel}
        onPress={onActionPress}
        isLoading={isActionLoading}
        style={styles.action}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  iconCircle: {
    width: ICON_CIRCLE_SIZE,
    height: ICON_CIRCLE_SIZE,
    borderRadius: ICON_CIRCLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSurface,
  },
  title: {
    ...textPresets.title,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  message: {
    ...textPresets.body,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  action: {
    alignSelf: 'stretch',
    marginTop: spacing.xl,
  },
});
