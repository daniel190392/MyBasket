import React from 'react';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BarcodeScannerModal } from '../BarcodeScannerModal';

import type {
  BarcodeCameraProps,
  BarcodeScanner,
} from '../../../../ports/BarcodeScanner';

let emit: BarcodeCameraProps['onBarcodeScanned'] = () => {};

function CaptureCamera({ onBarcodeScanned }: BarcodeCameraProps) {
  emit = onBarcodeScanned;
  return null;
}

const scanner: BarcodeScanner = {
  Camera: CaptureCamera,
  useCameraAccess: () => ({
    access: 'granted',
    requestAccess: () => {},
    openSettings: () => {},
  }),
};

function renderModal() {
  const onBarcodeScanned = jest.fn();
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <BarcodeScannerModal
        scanner={scanner}
        onBarcodeScanned={onBarcodeScanned}
        onCancel={jest.fn()}
      />
    </SafeAreaProvider>
  );
  return onBarcodeScanned;
}

describe('BarcodeScannerModal', () => {
  it('keeps looking after a misread and takes the first valid code', () => {
    const onBarcodeScanned = renderModal();

    emit({ value: '4006381333932', format: 'EAN_13' });
    expect(onBarcodeScanned).not.toHaveBeenCalled();

    emit({ value: '4006381333931', format: 'EAN_13' });
    emit({ value: '036000291452', format: 'UPC_A' });
    expect(onBarcodeScanned).toHaveBeenCalledTimes(1);
    expect(onBarcodeScanned).toHaveBeenCalledWith('4006381333931');
  });

  it('hands over a UPC-E as its UPC-A', () => {
    const onBarcodeScanned = renderModal();

    emit({ value: '04252614', format: 'UPC_E' });

    expect(onBarcodeScanned).toHaveBeenCalledWith('042100005264');
  });
});
