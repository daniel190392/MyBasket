# product-scanner

Camera scanner for React Native. It shows a live camera preview and reports the product barcodes it reads. Today only Android is implemented (CameraX + ML Kit); iOS (VisionKit) arrives with `host-ios`. Reading the printed text on a product (expiration dates) is planned as a second analyzer on the same view.

It is a **native view** (Fabric component): TypeScript on the React Native side, Kotlin on the Android side. It is generic: it does not know what a product is and does not depend on any feature.

## Usage

```tsx
import { ProductScannerView, useCameraAccess } from 'product-scanner';

const { access, requestAccess, openSettings } = useCameraAccess();

// Mounted only with the permission held.
access === 'granted' && (
  <ProductScannerView
    style={StyleSheet.absoluteFill}
    isActive={isFocused}
    onBarcodeScanned={({ value, format }) => lookUp(value)}
    onFailure={() => showFailure()}
  />
);
```

- `isActive` starts and stops the camera. Turn it off when the screen is not visible.
- `onBarcodeScanned` fires for EAN-13, EAN-8, UPC-A and UPC-E. The same code seen again within 2 seconds is not reported twice.
- `onError` reports `permission-denied`, `no-activity`, `camera-failed` or `analysis-failed`.
- `onFailure` fires only for the errors that stop the scanning (all but `analysis-failed`).
- `useCameraAccess` handles the camera permission: it asks when mounted, looks again when the app returns to the foreground and reports `requesting`, `granted`, `denied` or `blocked` (only the settings can grant it: `openSettings`). Mount the view only once it is `granted`.

## How it is built

```
src/
  ProductScannerViewNativeComponent.ts   The contract: props and events (read by codegen)
  ProductScannerView.tsx                 Public component; unwraps `nativeEvent`
  useCameraAccess.ts                     Camera permission (Android today)
  cameraAccess.ts, scannerFailure.ts     Pure rules: permission results and blocking errors
  index.ts                               Public exports
android/src/main/java/com/mybasket/productscanner/
  ScannerViewManager.kt      Creates the view and turns its callbacks into events
  ScannerView.kt             PreviewView + CameraX binding tied to the activity lifecycle
  BarcodeAnalyzer.kt         ML Kit barcode scanning on each frame, with repeat filtering
  ProductScannerPackage.kt   Registers the view manager
```

**The contract.** Codegen reads `ProductScannerViewNativeComponent.ts` and generates `ProductScannerViewManagerInterface` and its delegate; `ScannerViewManager` implements them, so a mismatch does not compile.

**The camera.** CameraX binds a `Preview` (what the user sees) and an `ImageAnalysis` (frames for ML Kit) to the activity lifecycle. `STRATEGY_KEEP_ONLY_LATEST` drops frames while ML Kit is busy, and each frame is closed only when ML Kit finishes with it. The ML Kit model is bundled in the APK, so it works offline.

## Linking it to a host

Add `"product-scanner": "^1.0.0"` to the host `package.json` and run `npm install` at the repo root. Autolinking registers the package and the host `AndroidManifest` gets the camera permission by manifest merge.

## Testing

The camera itself needs the native runtime, so there is no example app and it is checked in a host. The pure logic has Jest tests (`npm test`): `toCameraAccess` (permission result to `granted`, `denied` or `blocked`) and `isBlockingScannerError`. `useCameraAccess` is not covered: it needs `PermissionsAndroid`, `AppState` and `Linking`, which would call for a mock library.

### Pending checks when a host uses the view

Found by reading `ScannerView.bindCamera()`; neither has been reproduced yet.

- [ ] **Permission granted late.** With `isActive` already `true` and no permission, the view reports `permission-denied`. Granting the permission afterwards does not call `refreshCamera()` again. Check whether the preview starts; expected: it stays off until `isActive` is toggled or the view is reattached. `feature-home` avoids the case by mounting the view only once the permission is held (checked on an emulator, also granting it from the settings); the view itself is still unchecked.
- [ ] **Double binding.** Toggle `isActive` `true` → `false` → `true` while the camera provider is still loading (most likely on the first activation). Both pending listeners see `isCameraBound == true`, so `bindUseCases` may run twice and leave the first `BarcodeAnalyzer` unclosed.
