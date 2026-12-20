import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PIcon, borderWidth, colors, iconSize, spacing } from 'ui-components';

type ExpiredTabIconProps = {
  color: string;
  // Something is expired: a dot, with no number, tells it without color alone
  // (it appears or disappears).
  hasDot: boolean;
};

export function ExpiredTabIcon({ color, hasDot }: ExpiredTabIconProps) {
  return (
    <View>
      <PIcon name="alertTriangle" size={iconSize.lg} color={color} />
      {/* The tab's own label says "hay productos caducados": the dot is not
          read on its own. */}
      {hasDot && (
        <View
          style={styles.dot}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
    top: -borderWidth.thick,
    right: -borderWidth.thick,
    width: spacing.sm + borderWidth.thick * 2,
    height: spacing.sm + borderWidth.thick * 2,
    borderRadius: spacing.sm,
    backgroundColor: colors.error,
    // The ring keeps the dot apart from the icon.
    borderWidth: borderWidth.thick,
    borderColor: colors.background,
  },
});
