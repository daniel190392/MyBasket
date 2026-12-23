import React from 'react';
import { ProductScannerView, useCameraAccess } from 'product-scanner';

import type { BarcodeCameraProps, BarcodeScanner } from 'feature-home';

function BarcodeCamera({
  style,
  onBarcodeScanned,
  onFailure,
}: BarcodeCameraProps) {
  return (
    <ProductScannerView
      style={style}
      isActive
      onBarcodeScanned={({ value, format }) =>
        onBarcodeScanned({ value, format })
      }
      onFailure={onFailure}
    />
  );
}

// Connects the home's scanner port to `product-scanner`.
export const barcodeScanner: BarcodeScanner = {
  Camera: BarcodeCamera,
  useCameraAccess,
};
