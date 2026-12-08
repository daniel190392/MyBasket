import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  PButton,
  PCard,
  PIcon,
  PLink,
  colors,
  controlHeight,
  iconSize,
  spacing,
  textPresets,
} from 'ui-components';

import { spellDigits } from './barcode';
import { barcodeStrings } from './strings';

type BarcodeFieldProps = {
  barcode: string | null;
  onScanPress: () => void;
  onRemovePress: () => void;
};

// Optional field of the add form: a scan button, or the code already read.
export function BarcodeField({
  barcode,
  onScanPress,
  onRemovePress,
}: BarcodeFieldProps) {
  if (barcode === null) {
    return (
      <View style={styles.container}>
        <PButton
          title={barcodeStrings.scan}
          variant="secondary"
          icon="barcode"
          accessibilityRole="button"
          accessibilityLabel={barcodeStrings.scan}
          onPress={onScanPress}
        />
        <Text style={styles.caption}>{barcodeStrings.manualFillNote}</Text>
      </View>
    );
  }

  return (
    <PCard style={styles.card}>
      <View style={styles.heading}>
        <PIcon name="barcode" size={iconSize.md} color={colors.primaryText} />
        <Text style={styles.label}>{barcodeStrings.label}</Text>
      </View>
      <Text
        style={styles.value}
        accessibilityLabel={`${barcodeStrings.label}: ${spellDigits(barcode)}`}
      >
        {barcode}
      </Text>
      <Text style={styles.caption}>{barcodeStrings.manualFillNote}</Text>
      <View style={styles.actions}>
        <PLink
          link={barcodeStrings.scanAgain}
          accessibilityRole="button"
          accessibilityLabel={barcodeStrings.scanAgain}
          style={styles.action}
          onPress={onScanPress}
        />
        <PLink
          link={barcodeStrings.remove}
          accessibilityRole="button"
          accessibilityLabel={barcodeStrings.removeLabel}
          style={styles.action}
          onPress={onRemovePress}
        />
      </View>
    </PCard>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  card: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    ...textPresets.subtitle,
  },
  value: {
    ...textPresets.title,
  },
  caption: {
    ...textPresets.caption,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xxl,
  },
  action: {
    minHeight: controlHeight.md,
    justifyContent: 'center',
  },
});
