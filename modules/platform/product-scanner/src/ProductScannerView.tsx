import React from 'react';

import NativeProductScannerView from './ProductScannerViewNativeComponent';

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
  style?: StyleProp<ViewStyle>;
};

/**
 * Live camera preview that reports every product barcode it reads. The caller
 * must hold the camera permission before activating it: without it the view
 * reports `permission-denied` through `onError`.
 */
export function ProductScannerView({
  isActive,
  onBarcodeScanned,
  onError,
  style,
}: ProductScannerViewProps) {
  return (
    <NativeProductScannerView
      style={style}
      isActive={isActive}
      onBarcodeScanned={(event) => onBarcodeScanned(event.nativeEvent)}
      onScannerError={(event) => onError?.(event.nativeEvent)}
    />
  );
}
