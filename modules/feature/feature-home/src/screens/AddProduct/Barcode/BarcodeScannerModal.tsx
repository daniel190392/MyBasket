import React, { useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PButton, colors, spacing, textPresets } from 'ui-components';

import { readBarcode } from '../../../domain/actions/gtin';
import { scannerMessages, scannerStrings } from './strings';
import { scannerStage } from './scannerStage';

import type {
  BarcodeScan,
  BarcodeScanner,
} from '../../../ports/BarcodeScanner';

type BarcodeScannerModalProps = {
  scanner: BarcodeScanner;
  // Called once, with the digits of the first valid code read.
  onBarcodeScanned: (barcode: string) => void;
  onCancel: () => void;
};

// Full screen scanner, shown while it is mounted.
export function BarcodeScannerModal({
  scanner,
  onBarcodeScanned,
  onCancel,
}: BarcodeScannerModalProps) {
  const { Camera, useCameraAccess } = scanner;
  const insets = useSafeAreaInsets();
  const { access, requestAccess, openSettings } = useCameraAccess();
  const [hasCameraFailed, setHasCameraFailed] = useState(false);
  const hasScanned = useRef(false);
  const stage = scannerStage(access, hasCameraFailed);

  // The camera can read more codes before the modal is gone. A misread (wrong
  // check digit) is ignored and the camera keeps looking.
  const handleBarcodeScanned = ({ value, format }: BarcodeScan) => {
    if (hasScanned.current) return;
    const barcode = readBarcode(value, format);
    if (barcode === null) return;
    hasScanned.current = true;
    onBarcodeScanned(barcode);
  };

  return (
    <Modal animationType="slide" onRequestClose={onCancel}>
      <View
        style={[
          styles.container,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
      >
        <View style={styles.camera}>
          {stage === 'scanning' && (
            <Camera
              style={styles.camera}
              onBarcodeScanned={handleBarcodeScanned}
              onFailure={() => setHasCameraFailed(true)}
            />
          )}
        </View>
        <View style={styles.panel}>
          <Text style={styles.title} accessibilityRole="header">
            {scannerStrings.title}
          </Text>
          <Text style={styles.message} accessibilityLiveRegion="polite">
            {scannerMessages[stage]}
          </Text>
          {stage === 'denied' && (
            <PButton
              title={scannerStrings.allowCamera}
              accessibilityRole="button"
              accessibilityLabel={scannerStrings.allowCamera}
              onPress={requestAccess}
            />
          )}
          {stage === 'blocked' && (
            <PButton
              title={scannerStrings.openSettings}
              accessibilityRole="button"
              accessibilityLabel={scannerStrings.openSettings}
              onPress={openSettings}
            />
          )}
          {stage === 'failed' && (
            <PButton
              title={scannerStrings.retry}
              accessibilityRole="button"
              accessibilityLabel={scannerStrings.retry}
              // The view was removed on failure, so this mounts a new one.
              onPress={() => setHasCameraFailed(false)}
            />
          )}
          <PButton
            title={scannerStrings.cancel}
            variant="secondary"
            accessibilityRole="button"
            accessibilityLabel={scannerStrings.cancel}
            onPress={onCancel}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  camera: {
    flex: 1,
  },
  panel: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    ...textPresets.title,
  },
  message: {
    ...textPresets.caption,
  },
});
