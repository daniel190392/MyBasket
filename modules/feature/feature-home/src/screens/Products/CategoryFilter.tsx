import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { PChip, spacing } from 'ui-components';

import { categoryLabels, homeStrings } from '../strings';

import type { ProductCategory } from '../../domain/product/product';

const CATEGORIES = Object.keys(categoryLabels) as ProductCategory[];

type CategoryFilterProps = {
  // `null` is "all categories".
  category: ProductCategory | null;
  onCategoryPress: (category: ProductCategory | null) => void;
};

export function CategoryFilter({
  category,
  onCategoryPress,
}: CategoryFilterProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.chips}
    >
      <PChip
        label={homeStrings.allCategories}
        isSelected={category === null}
        onPress={() => onCategoryPress(null)}
      />
      {CATEGORIES.map((candidate) => (
        <PChip
          key={candidate}
          label={categoryLabels[candidate]}
          isSelected={category === candidate}
          onPress={() => onCategoryPress(candidate)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // A horizontal ScrollView shrinks by default, and the list below takes the
  // free height, so without this the chips are cut off.
  scroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  chips: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
});
