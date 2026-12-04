export type CameraAccess = 'requesting' | 'granted' | 'denied' | 'blocked';

// Maps the result of `PermissionsAndroid.request`.
export function toCameraAccess(permissionResult: string): CameraAccess {
  if (permissionResult === 'granted') return 'granted';
  // The system will not ask again: only the app settings can grant it.
  if (permissionResult === 'never_ask_again') return 'blocked';
  return 'denied';
}
