import type { IconName } from '../iconShapes';

// The identity of "no connection" (a timeout counts as one). It lives here so
// every feature shows it the same way; containers that do not use
// `PConnectionError` (the banner over a list, the load-more footer) read it
// from here.
export const connectionErrorCopy: {
  readonly title: string;
  readonly message: string;
  readonly icon: IconName;
} = {
  title: 'Sin conexión',
  message: 'Revisa tu conexión a internet.',
  icon: 'wifiOff',
};
