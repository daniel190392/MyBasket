import type { CameraAccess } from '../../../ports/BarcodeScanner';

export type ScannerStage =
  | 'waiting'
  | 'scanning'
  | 'denied'
  | 'blocked'
  | 'failed';

export function scannerStage(
  access: CameraAccess,
  hasCameraFailed: boolean
): ScannerStage {
  if (access === 'requesting') return 'waiting';
  if (access !== 'granted') return access;
  return hasCameraFailed ? 'failed' : 'scanning';
}
