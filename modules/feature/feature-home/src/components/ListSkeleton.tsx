import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MSkeleton } from 'ui-animation';
import { PCard, borderRadius, spacing } from 'ui-components';

import { homeStrings } from '../screens/strings';

const SKELETON_ROW_COUNT = 5;
const TILE_SIZE = 56;
const NAME_WIDTH = '60%';
const QUANTITY_WIDTH = '30%';
const BADGE_WIDTH = 120;
// Heights measured on the real row (name, quantity and badge) so the list does
// not shift when it replaces the skeleton.
const NAME_HEIGHT = 24;
const QUANTITY_HEIGHT = 18;
const BADGE_HEIGHT = 26;

// Placeholder rows with the shape of a ProductRow, shown while the first page
// loads. The screen reader gets one announcement, not five empty rows.
export function ListSkeleton() {
  return (
    <View
      style={styles.list}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={homeStrings.loadingProducts}
    >
      {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
        <PCard key={index}>
          <View style={styles.row}>
            <MSkeleton
              width={TILE_SIZE}
              height={TILE_SIZE}
              radius={borderRadius.md}
            />
            <View style={styles.details}>
              <MSkeleton width={NAME_WIDTH} height={NAME_HEIGHT} />
              <MSkeleton width={QUANTITY_WIDTH} height={QUANTITY_HEIGHT} />
              <MSkeleton
                width={BADGE_WIDTH}
                height={BADGE_HEIGHT}
                radius={borderRadius.full}
              />
            </View>
          </View>
        </PCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Same side margin and gap as the real list, so nothing jumps when it
  // replaces the skeleton.
  list: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  details: {
    flex: 1,
    gap: spacing.xs,
  },
});
