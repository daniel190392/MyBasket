import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PButton, spacing } from 'ui-components';

import type {
  BarcodeCameraProps,
  BarcodeScanner,
} from '../ports/BarcodeScanner';

const SAMPLE_BARCODE = '4006381333931';

function FakeCamera({ style, onBarcodeScanned }: BarcodeCameraProps) {
  return (
    <View style={[style, styles.container]}>
      <PButton
        title="Simular lectura"
        accessibilityRole="button"
        accessibilityLabel="Simular lectura"
        onPress={() =>
          onBarcodeScanned({ value: SAMPLE_BARCODE, format: 'EAN_13' })
        }
      />
    </View>
  );
}

// Stands in for the camera where there is none (the Expo example).
export const fakeBarcodeScanner: BarcodeScanner = {
  Camera: FakeCamera,
  useCameraAccess: () => ({
    access: 'granted',
    requestAccess: () => {},
    openSettings: () => {},
  }),
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    padding: spacing.lg,
  },
});
