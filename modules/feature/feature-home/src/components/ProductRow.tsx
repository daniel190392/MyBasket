import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  PBadge,
  PCard,
  PIcon,
  PIconButton,
  borderRadius,
  borderWidth,
  colors,
  iconSize,
  spacing,
  textPresets,
  typography,
} from 'ui-components';

import type { PBadgeProps } from 'ui-components';

const INITIAL_TILE_SIZE = 56;

type ProductRowProps = {
  name: string;
  quantityLabel: string;
  expiration: PBadgeProps;
  // The product that has just been added: tinted and outlined, so the cue is
  // not the color alone.
  isHighlighted?: boolean;
  // Without it the row has no star.
  favorite?: {
    isFavorite: boolean;
    accessibilityLabel: string;
    onPress: () => void;
  };
  // Without it the row has no trash button. Expired products can only be
  // removed, so they get this and no star.
  removal?: {
    accessibilityLabel: string;
    onPress: () => void;
  };
};

// One spoken sentence for the whole product, for example
// "Pollo fresco, 1 unidad, Caduca mañana". The middle dot of the quantity is a
// visual separator and would be read aloud, so it becomes a comma.
export function productRowAccessibilityLabel(
  name: string,
  quantityLabel: string,
  expirationTitle: string
): string {
  return [name, quantityLabel.replace(/\s*·\s*/g, ', '), expirationTitle].join(
    ', '
  );
}

export function ProductRow({
  name,
  quantityLabel,
  expiration,
  isHighlighted = false,
  favorite,
  removal,
}: ProductRowProps) {
  return (
    // The key makes the card a new native view when the highlight starts or
    // ends. Observed on Android: changing the background and border of an
    // elevated view leaves gray shadow stripes at its sides; a fresh view
    // does not.
    <PCard
      key={isHighlighted ? 'highlighted' : 'plain'}
      style={isHighlighted ? styles.highlighted : undefined}
    >
      <View style={styles.row}>
        {/* A single stop for the screen reader: the initial, name, quantity and
            expiry are read together. The star and the trash stay outside so
            they remain reachable on their own. */}
        <View
          accessible
          accessibilityLabel={productRowAccessibilityLabel(
            name,
            quantityLabel,
            expiration.title
          )}
          style={styles.info}
        >
          <View style={styles.initialTile}>
            <Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.details}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.quantity}>{quantityLabel}</Text>
            <PBadge {...expiration} />
          </View>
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
              color={
                favorite.isFavorite ? colors.primaryText : colors.textMuted
              }
              filled={favorite.isFavorite}
            />
          </Pressable>
        )}
        {removal && (
          <PIconButton
            icon="trash"
            variant="destructive"
            accessibilityLabel={removal.accessibilityLabel}
            onPress={removal.onPress}
          />
        )}
      </View>
    </PCard>
  );
}

const styles = StyleSheet.create({
  highlighted: {
    backgroundColor: colors.softHighlight,
    borderWidth: borderWidth.thick,
    borderColor: colors.primaryText,
  },
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  info: {
    flex: 1,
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
    color: colors.primaryText,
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
