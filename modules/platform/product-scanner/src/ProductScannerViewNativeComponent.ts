import { codegenNativeComponent } from 'react-native';

import type { CodegenTypes, HostComponent, ViewProps } from 'react-native';

type BarcodeScannedEvent = Readonly<{
  value: string;
  format: string;
}>;

type ScannerErrorEvent = Readonly<{
  code: string;
  message: string;
}>;

// Codegen reads this file to generate the native view manager interface, so the
// props and events here are the contract the Kotlin (and later Swift) view must meet.
export interface NativeProps extends ViewProps {
  isActive: boolean;
  onBarcodeScanned?: CodegenTypes.DirectEventHandler<BarcodeScannedEvent>;
  onScannerError?: CodegenTypes.DirectEventHandler<ScannerErrorEvent>;
}

export default codegenNativeComponent<NativeProps>(
  'ProductScannerView'
) as HostComponent<NativeProps>;
