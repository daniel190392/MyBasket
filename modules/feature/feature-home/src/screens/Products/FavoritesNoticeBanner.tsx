import React, { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { PBanner, spacing } from 'ui-components';

import { useFavorites } from '../../state/FavoritesProvider';
import { favoriteStrings } from '../strings';

// Why the last star did not stay. It goes away on the next star or on leaving
// the tab.
export function FavoritesNoticeBanner() {
  const { notice, clearNotice } = useFavorites();
  useFocusEffect(useCallback(() => clearNotice, [clearNotice]));
  if (notice === null) return null;

  return (
    <View style={styles.banner}>
      {notice.kind === 'limit' ? (
        <PBanner
          variant="warning"
          icon="alertTriangle"
          message={favoriteStrings.limit}
        />
      ) : (
        <PBanner
          variant="danger"
          icon="alertTriangle"
          message={favoriteStrings.failed(notice.action, notice.code)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
});
