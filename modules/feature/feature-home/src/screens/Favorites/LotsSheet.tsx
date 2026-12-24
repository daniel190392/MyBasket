import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import {
  PBadge,
  PBanner,
  PBottomSheet,
  PButton,
  colors,
  spacing,
  textPresets,
} from 'ui-components';

import { expirationBadge, quantityLabel } from '../productLabels';
import { favoritesTabStrings } from './strings';
import { useLots } from './useLots';

import type { Favorite } from '../../domain/product/favorite';

type LotsSheetProps = {
  // `null` closes the panel.
  favorite: Favorite | null;
  now: Date;
  onAddLotPress: () => void;
  onClose: () => void;
  onClosed: () => void;
};

// The items behind a favorite, only to read: they are edited in the pantry.
export function LotsSheet({
  favorite,
  now,
  onAddLotPress,
  onClose,
  onClosed,
}: LotsSheetProps) {
  // The title and the rows stay while the panel leaves.
  const [shown, setShown] = useState(favorite);
  useEffect(() => {
    if (favorite) setShown(favorite);
  }, [favorite]);
  const lots = useLots(shown?.barcode ?? null);

  return (
    <PBottomSheet
      isVisible={favorite !== null}
      title={shown?.name ?? ''}
      closeLabel={favoritesTabStrings.close}
      onClose={onClose}
      onClosed={() => {
        setShown(null);
        onClosed();
      }}
    >
      {lots.status === 'loading' && (
        <ActivityIndicator
          accessibilityLabel={favoritesTabStrings.loadingLots}
          color={colors.primaryText}
        />
      )}
      {lots.status === 'error' && (
        <PBanner
          variant="danger"
          icon="alertTriangle"
          message={favoritesTabStrings.lotsError}
          actionLabel={favoritesTabStrings.retry}
          onActionPress={lots.retry}
        />
      )}
      {lots.status === 'ready' &&
        lots.lots.map((lot) => (
          <View key={lot.id} accessible style={styles.lot}>
            <Text style={styles.quantity}>{quantityLabel(lot.quantity)}</Text>
            <PBadge {...expirationBadge(lot, now)} />
          </View>
        ))}
      <PButton title={favoritesTabStrings.addLot} onPress={onAddLotPress} />
    </PBottomSheet>
  );
}

const styles = StyleSheet.create({
  lot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quantity: {
    ...textPresets.body,
  },
});
