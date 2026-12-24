import React, { useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  findNodeHandle,
} from 'react-native';
import {
  PBadge,
  PCard,
  PIconButton,
  borderRadius,
  borderWidth,
  colors,
  spacing,
  textPresets,
  tileSize,
  typography,
} from 'ui-components';

import type { PBadgeProps } from 'ui-components';

type ProductRowProps = {
  name: string;
  quantityLabel: string;
  expiration: PBadgeProps;
  // The product that has just been added: tinted and outlined, so the cue is
  // not the color alone.
  isHighlighted?: boolean;
  // Makes the row a button. It gets the node of the row, to give the screen
  // reader back to it.
  onPress?: (node: number | null) => void;
  // What the press does, for the screen reader.
  accessibilityHint?: string;
  // What the screen reader says instead of name, quantity and expiry.
  accessibilityLabel?: string;
  // A line of help under the badge.
  note?: string;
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
  onPress,
  accessibilityHint,
  accessibilityLabel,
  note,
  favorite,
  removal,
}: ProductRowProps) {
  const infoRef = useRef<View>(null);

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
        <Pressable
          ref={infoRef}
          accessible
          accessibilityRole={onPress ? 'button' : undefined}
          accessibilityHint={accessibilityHint}
          accessibilityLabel={[
            accessibilityLabel ??
              productRowAccessibilityLabel(
                name,
                quantityLabel,
                expiration.title
              ),
            note,
          ]
            .filter(Boolean)
            .join(', ')}
          disabled={!onPress}
          onPress={() => onPress?.(findNodeHandle(infoRef.current))}
          style={styles.info}
        >
          <View style={styles.initialTile}>
            <Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.details}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.quantity}>{quantityLabel}</Text>
            <PBadge {...expiration} />
            {note && <Text style={styles.quantity}>{note}</Text>}
          </View>
        </Pressable>
        {favorite && (
          <PIconButton
            icon="star"
            isSelected={favorite.isFavorite}
            accessibilityLabel={favorite.accessibilityLabel}
            onPress={favorite.onPress}
          />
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
    width: tileSize,
    height: tileSize,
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
