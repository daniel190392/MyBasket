import React from 'react';

import NativeProductScannerView from './ProductScannerViewNativeComponent';
import { isBlockingScannerError } from './scannerFailure';

import type { StyleProp, ViewStyle } from 'react-native';

export type ScannedBarcode = {
  value: string;
  format: string;
};

export type ScannerError = {
  code: string;
  message: string;
};

export type ProductScannerViewProps = {
  /** Camera runs only while true; turn it off when the screen is not visible. */
  isActive: boolean;
  onBarcodeScanned: (barcode: ScannedBarcode) => void;
  onError?: (error: ScannerError) => void;
  /** The camera cannot be used: only the errors that stop the scanning. */
  onFailure?: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Live camera preview that reports every product barcode it reads. Mount it
 * only once `useCameraAccess` reports `granted`: without the permission the view
 * reports `permission-denied` through `onError`.
 */
export function ProductScannerView({
  isActive,
  onBarcodeScanned,
  onError,
  onFailure,
  style,
}: ProductScannerViewProps) {
  return (
    <NativeProductScannerView
      style={style}
      isActive={isActive}
      onBarcodeScanned={(event) => onBarcodeScanned(event.nativeEvent)}
      onScannerError={({ nativeEvent }) => {
        onError?.(nativeEvent);
        if (isBlockingScannerError(nativeEvent.code)) onFailure?.();
      }}
    />
  );
}
