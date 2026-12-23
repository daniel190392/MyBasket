import type { ComponentType } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export type CameraAccess = 'requesting' | 'granted' | 'denied' | 'blocked';

export type CameraPermission = {
  access: CameraAccess;
  requestAccess: () => void;
  openSettings: () => void;
};

// A code the camera read: its digits and the format it recognised (`EAN_13`,
// `UPC_E`...). The adapter only passes them on; the rules live in the feature.
export type BarcodeScan = {
  value: string;
  format: string;
};

export type BarcodeCameraProps = {
  style?: StyleProp<ViewStyle>;
  // Called with each code read.
  onBarcodeScanned: (scan: BarcodeScan) => void;
  // The camera cannot be used.
  onFailure: () => void;
};

// Port for the camera: only the capability, the scanning screen belongs to the
// feature. It must be a stable object, because the hook is called from it. The
// feature never imports the platform module itself.
export type BarcodeScanner = {
  Camera: ComponentType<BarcodeCameraProps>;
  useCameraAccess: () => CameraPermission;
};
