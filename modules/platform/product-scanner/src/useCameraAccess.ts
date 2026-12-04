import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, PermissionsAndroid } from 'react-native';

import { toCameraAccess } from './cameraAccess';

import type { CameraAccess } from './cameraAccess';

const CAMERA = PermissionsAndroid.PERMISSIONS.CAMERA;

// Asks for the camera when mounted, and looks again when the app comes back to
// the foreground, in case the user granted it in the settings.
export function useCameraAccess() {
  const [access, setAccess] = useState<CameraAccess>('requesting');

  const requestAccess = useCallback(() => {
    PermissionsAndroid.request(CAMERA)
      .then((result) => setAccess(toCameraAccess(result)))
      .catch(() => setAccess('denied'));
  }, []);

  const openSettings = useCallback(() => {
    // Without the settings screen the user stays where the reason is shown.
    Linking.openSettings().catch(() => setAccess('blocked'));
  }, []);

  useEffect(() => {
    requestAccess();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      PermissionsAndroid.check(CAMERA)
        .then((isGranted) => {
          if (isGranted) setAccess('granted');
        })
        // The caller already explains that there is no access.
        .catch(() => setAccess('denied'));
    });
    return () => subscription.remove();
  }, [requestAccess]);

  return { access, requestAccess, openSettings };
}
