# product-scanner

Camera scanner for React Native. It shows a live camera preview and reports the product barcodes it reads. Today only Android is implemented (CameraX + ML Kit); iOS (VisionKit) arrives with `host-ios`. Reading the printed text on a product (expiration dates) is planned as a second analyzer on the same view.

It is a **native view** (Fabric component): TypeScript on the React Native side, Kotlin on the Android side. It is generic: it does not know what a product is and does not depend on any feature.

## Usage

```tsx
import { ProductScannerView } from 'product-scanner';

<ProductScannerView
  style={StyleSheet.absoluteFill}
  isActive={isFocused}
  onBarcodeScanned={({ value, format }) => lookUp(value)}
  onError={({ code }) => showMessage(code)}
/>;
```

- `isActive` starts and stops the camera. Turn it off when the screen is not visible.
- `onBarcodeScanned` fires for EAN-13, EAN-8, UPC-A and UPC-E. The same code seen again within 2 seconds is not reported twice.
- `onError` reports `permission-denied`, `no-activity`, `camera-failed` or `analysis-failed`.
- **The caller asks for the camera permission** (`PermissionsAndroid` in React Native) before activating the view. The module only declares it in its manifest and reports `permission-denied` if it is missing.

## How it is built

```
src/
  ProductScannerViewNativeComponent.ts   The contract: props and events (read by codegen)
  ProductScannerView.tsx                 Public component; unwraps `nativeEvent`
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

The module needs the native runtime, so it has no unit tests or example app; it is checked in a host. Not verified yet on a device.
