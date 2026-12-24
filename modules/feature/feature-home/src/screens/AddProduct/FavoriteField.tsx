import React, { useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  PIcon,
  borderRadius,
  borderWidth,
  colors,
  iconButtonSize,
  iconSize,
  spacing,
  textPresets,
} from 'ui-components';

import { useFavorites } from '../../state/FavoritesProvider';
import { favoriteStrings } from '../strings';

type FavoriteFieldProps = {
  barcode: string | null;
  isChosen: boolean;
  onToggle: () => void;
};

// Keeps the product as a favorite when it is saved. A favorite is told apart
// by its barcode, so without one the row is off and says why. One already kept
// is removed from the pantry or its tab, not from here.
export function FavoriteField({
  barcode,
  isChosen,
  onToggle,
}: FavoriteFieldProps) {
  const { isLoaded, isFavorite, isFull } = useFavorites();
  // Set by a tap with no room left: the reason shows under the row.
  const [wasRefused, setWasRefused] = useState(false);
  if (!isLoaded) return null;

  const isKept = barcode !== null && isFavorite(barcode);
  const isOn = isKept || isChosen;
  const isDisabled = barcode === null || isKept;
  const hint =
    barcode === null
      ? favoriteStrings.fieldWithoutBarcode
      : isKept
        ? favoriteStrings.fieldAlreadyKept
        : favoriteStrings.fieldHint;
  const color = barcode === null ? colors.textDisabled : colors.primaryText;

  return (
    <View style={styles.field}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${favoriteStrings.field}, ${hint}`}
        accessibilityState={{ selected: isOn, disabled: isDisabled }}
        disabled={isDisabled}
        onPress={() => {
          if (isFull && !isChosen) {
            setWasRefused(true);
            AccessibilityInfo.announceForAccessibility(favoriteStrings.limit);
            return;
          }
          onToggle();
        }}
        style={[styles.row, isOn && styles.rowOn]}
      >
        <View style={styles.star}>
          <PIcon name="star" size={iconSize.lg} color={color} filled={isOn} />
        </View>
        <View style={styles.texts}>
          <Text style={[styles.title, barcode === null && styles.titleOff]}>
            {favoriteStrings.field}
          </Text>
          <Text style={styles.hint}>{hint}</Text>
        </View>
      </Pressable>
      {wasRefused && isFull && !isDisabled && (
        <Text style={styles.limit}>{favoriteStrings.limit}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  limit: {
    ...textPresets.caption,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: borderWidth.thin,
    borderColor: colors.border,
  },
  rowOn: {
    backgroundColor: colors.softHighlight,
    borderColor: colors.primaryText,
  },
  star: {
    width: iconButtonSize,
    height: iconButtonSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
  },
  title: {
    ...textPresets.label,
  },
  titleOff: {
    color: colors.textDisabled,
  },
  hint: {
    ...textPresets.caption,
  },
});
