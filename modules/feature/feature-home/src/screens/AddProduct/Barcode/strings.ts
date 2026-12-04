import type { ScannerStage } from './scannerStage';

export const barcodeStrings = {
  scan: 'Escanear código de barras',
  label: 'Código de barras',
  manualFillNote: 'No rellena los datos del producto: complétalos a mano.',
  scanAgain: 'Volver a escanear',
  remove: 'Quitar',
  removeLabel: 'Quitar el código de barras',
  scanned: 'Código leído',
} as const;

const NO_ACCESS_MESSAGE =
  'Sin acceso a la cámara. Permítelo para escanear o añade el producto a mano.';

export const scannerStrings = {
  title: 'Escanear código',
  allowCamera: 'Permitir cámara',
  openSettings: 'Abrir ajustes',
  retry: 'Reintentar',
  cancel: 'Cancelar',
} as const;

export const scannerMessages: Record<ScannerStage, string> = {
  waiting: 'Esperando el permiso de cámara…',
  scanning: 'Apunta la cámara al código de barras del producto',
  denied: NO_ACCESS_MESSAGE,
  blocked: NO_ACCESS_MESSAGE,
  failed: 'No se pudo abrir la cámara. Inténtalo de nuevo.',
};
