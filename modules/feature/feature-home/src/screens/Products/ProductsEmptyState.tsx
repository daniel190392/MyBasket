import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PButton, spacing, textPresets } from 'ui-components';

import { homeStrings } from '../strings';

type ProductsEmptyStateProps = {
  // What is typed in the search box, trimmed; empty when only a category is set.
  searchedTerm: string;
  isFilterActive: boolean;
  // Whether the expired tab has products: it changes what an empty list says.
  hasExpired: boolean;
  onAddProductPress: () => void;
  onViewExpiredPress: () => void;
  onClearSearchPress: () => void;
};

type EmptyContent = {
  title: string;
  caption?: string;
  primary?: { title: string; icon?: 'plus'; onPress: () => void };
  secondary?: { title: string; onPress: () => void };
};

// The pantry lists only products that can still be used, so "empty" can mean
// that everything is in the expired tab: the text must not say the pantry has
// nothing when it does.
function contentFor({
  searchedTerm,
  isFilterActive,
  hasExpired,
  onAddProductPress,
  onViewExpiredPress,
  onClearSearchPress,
}: ProductsEmptyStateProps): EmptyContent {
  const viewExpired = {
    title: homeStrings.viewExpired,
    onPress: onViewExpiredPress,
  };
  const clearSearch = {
    title: homeStrings.clearSearch,
    onPress: onClearSearchPress,
  };

  if (!isFilterActive) {
    return hasExpired
      ? {
          title: homeStrings.noCurrentTitle,
          caption: homeStrings.noCurrentCaption,
          primary: {
            title: homeStrings.addFirstProductButton,
            icon: 'plus',
            onPress: onAddProductPress,
          },
          secondary: viewExpired,
        }
      : {
          title: homeStrings.emptyPantryTitle,
          caption: homeStrings.emptyPantryCaption,
          primary: {
            title: homeStrings.addFirstProductButton,
            icon: 'plus',
            onPress: onAddProductPress,
          },
        };
  }

  if (!hasExpired) {
    return searchedTerm !== ''
      ? {
          title: homeStrings.noSearchResults(searchedTerm),
          secondary: clearSearch,
        }
      : { title: homeStrings.noResults };
  }

  return searchedTerm !== ''
    ? {
        title: homeStrings.noCurrentSearchTitle(searchedTerm),
        caption: homeStrings.noCurrentSearchCaption,
        primary: clearSearch,
        secondary: viewExpired,
      }
    : {
        title: homeStrings.noCurrentCategoryTitle,
        secondary: viewExpired,
      };
}

export function ProductsEmptyState(props: ProductsEmptyStateProps) {
  const { title, caption, primary, secondary } = contentFor(props);

  return (
    <View style={styles.emptyState}>
      <Text style={styles.title}>{title}</Text>
      {caption && <Text style={styles.caption}>{caption}</Text>}
      {primary && (
        <PButton
          title={primary.title}
          icon={primary.icon}
          accessibilityRole="button"
          onPress={primary.onPress}
        />
      )}
      {secondary && (
        <PButton
          title={secondary.title}
          accessibilityRole="button"
          variant="secondary"
          onPress={secondary.onPress}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyState: {
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.xxl,
  },
  title: {
    ...textPresets.title,
    textAlign: 'center',
  },
  caption: {
    ...textPresets.caption,
    textAlign: 'center',
  },
});
