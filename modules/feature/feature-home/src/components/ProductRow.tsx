import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  PBadge,
  PCard,
  PIcon,
  borderRadius,
  colors,
  iconSize,
  spacing,
  textPresets,
  typography,
} from 'ui-components';

import type { BadgeVariant } from 'ui-components';

const INITIAL_TILE_SIZE = 56;

type ProductRowProps = {
  name: string;
  quantityLabel: string;
  expirationLabel: string;
  expirationVariant: BadgeVariant;
  // Without it the row has no star.
  favorite?: {
    isFavorite: boolean;
    accessibilityLabel: string;
    onPress: () => void;
  };
};

export function ProductRow({
  name,
  quantityLabel,
  expirationLabel,
  expirationVariant,
  favorite,
}: ProductRowProps) {
  return (
    <PCard>
      <View style={styles.row}>
        <View style={styles.initialTile}>
          <Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.details}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.quantity}>{quantityLabel}</Text>
          <PBadge title={expirationLabel} variant={expirationVariant} />
        </View>
        {favorite && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={favorite.accessibilityLabel}
            accessibilityState={{ selected: favorite.isFavorite }}
            hitSlop={spacing.md}
            onPress={favorite.onPress}
          >
            <PIcon
              name="star"
              size={iconSize.lg}
              color={favorite.isFavorite ? colors.primary : colors.textMuted}
              filled={favorite.isFavorite}
            />
          </Pressable>
        )}
      </View>
    </PCard>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  initialTile: {
    width: INITIAL_TILE_SIZE,
    height: INITIAL_TILE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
    backgroundColor: colors.softHighlight,
  },
  initial: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  details: {
    flex: 1,
    gap: spacing.xs,
  },
  name: {
    ...textPresets.title,
  },
  quantity: {
    ...textPresets.caption,
  },
});
