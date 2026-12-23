import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import {
  PButton,
  PIcon,
  colors,
  connectionErrorCopy,
  iconSize,
  spacing,
  textPresets,
} from 'ui-components';

import { listErrorStrings } from '../screens/strings';

import type { ProductErrorCode } from '../domain/repository/ProductRepositoryError';

type LoadMoreFooterProps = {
  isLoading: boolean;
  // Why the next page did not load; `null` when it did.
  errorCode: ProductErrorCode | null;
  onRetryPress: () => void;
};

// Sits at the end of a paginated list; renders nothing when there is nothing
// to say.
export function LoadMoreFooter({
  isLoading,
  errorCode,
  onRetryPress,
}: LoadMoreFooterProps) {
  if (isLoading) {
    return (
      <View style={styles.footer}>
        <ActivityIndicator color={colors.primaryText} />
      </View>
    );
  }
  if (errorCode !== null) {
    return (
      <View style={styles.footer}>
        {/* The message is an alert region: announced once, when it appears. */}
        <View accessibilityRole="alert" style={styles.messageRow}>
          <PIcon
            name={
              errorCode === 'offline'
                ? connectionErrorCopy.icon
                : 'alertTriangle'
            }
            size={iconSize.sm}
            color={colors.error}
          />
          <Text style={styles.message}>
            {listErrorStrings.loadMore(errorCode)}
          </Text>
        </View>
        <PButton
          title={listErrorStrings.retry}
          variant="secondary"
          onPress={onRetryPress}
        />
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  footer: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  message: {
    ...textPresets.caption,
    flexShrink: 1,
    textAlign: 'center',
  },
});
