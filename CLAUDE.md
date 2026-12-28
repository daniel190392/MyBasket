# MyBasket

Mobile app under development, organized as a monorepo (npm workspaces). React Native screens and components are built as reusable modules that are embedded in native host apps.

## What the app is

A household supplies basket: a list of the products kept in stock, with their expiration dates, to avoid them going bad.

- **Iteration 1**: product inventory with expiration date tracking.
- **Iteration 2**: a kitchen feature that suggests dishes to prepare with the available products, prioritizing those closest to expiring.

## Project goal

Personal learning project. The focus is architecture, not the product:

- Create a native **host app** that integrates React Native modules (and Flutter later) to test how apps integrate and communicate with each other.
- Learn **React Native architecture**, **Kotlin on Android** and **Swift on iOS**.

## Structure

```
apps/
  host-android/        Native Android app (Kotlin/Gradle) that hosts React Native views
  host-ios/            Native iOS app (empty for now)
modules/
  ui/                    Design system libraries (one package each, own example app)
    ui-components/       Component library and theme in React Native + TypeScript
    ui-animation/        Animation components that consume the ui-components tokens
  auth/                  Authentication modules (one package each, own example app)
    auth-flow/           Login flow, session state and backend contract (mock + swappable provider)
  platform/              Device capabilities exposed to React Native (native code inside)
    secure-storage/      Encrypted key-value storage (Android Keystore, iOS Keychain later)
    product-scanner/     Native camera view that reads product barcodes (CameraX + ML Kit)
    date-picker/         Native calendar dialog (Android DatePickerDialog, in Spanish)
  data/                  Access to the backend (TypeScript only, no native code)
    api-client/          HTTP client: Bearer token, typed errors
  feature/               Business features
    feature-home/        Home feature in React Native: product list, favorites, add product (own navigation)
    feature-side-menu/   Side menu: user name and sign out, meant to grow with more options
metro.config.js        Monorepo Metro config (projectRoot = apps/host-android)
```

The folders under `modules/` are **families**. The first version is a monorepo, but each family is meant to become its own repository later, and each host (`apps/host-*`) too. Until then, keep the boundaries clean: packages depend on each other by name with a semver range (not `file:` or relative paths) and never import across families through relative paths.

### `modules/ui/ui-components`

UI library with the `P` prefix (`PButton`, `PCard`, `PBadge`, `PInput`, `PLink`, `PIcon`, `PChip`, `PFab`, `PIconButton`, `PMenu`, `PToast`, `PDateField`, `PDialog`, `PBanner`, `PErrorState`, `PConnectionError`, `PSelectField`, `PBottomSheet`, `POptionList`) and a theme (`colors`, `spacing`, typography, borders, shadows, `textPresets`). Built with `react-native-builder-bob` (`module` and `commonjs` targets, types via `tsc`) into `lib/`.

- Source code: `src/components` and `src/theme`; everything is exported from `src/index.ts`.
- `example/` is an Expo showcase app with one screen per component.
- Build: `npm run build` inside the module. Tests: `npm test` (Jest, for pure logic such as the date formatting of `PDateField`, and with `@testing-library/react-native` for the render of `PErrorState` and `PConnectionError`; the `prettier` stub in `src/testing/` is the one `feature-home` uses).

### `modules/auth/auth-flow`

Authentication module in React Native + TypeScript, built with `react-native-builder-bob` like the UI libraries. A small ports-and-adapters core behind a thin React layer: `domain` (types, `AuthError`, the `AuthProvider` and `SessionStorage` ports, validation), `data` (`RemoteAuthProvider`), `application` (`AuthService`, session reducer, `AuthSessionProvider`, `useAuth`) and `presentation` (screens and the `SignUpFlow` / `PasswordRecoveryFlow` flows). UI comes from `ui-components` (peer dependency).

- The host builds `new AuthService(provider, storage)` once and passes it to `AuthSessionProvider`. A different backend means writing an `AuthProvider` adapter in `data/` and swapping it there.
- The shared mock (`MockAuthProvider`, `InMemorySessionStorage`) lives in `src/testing/`: it is not exported nor built, and the example and the tests import it by relative path. Demo credentials are in `DEFAULT_MOCK_USERS`. Unit tests: `npm test` inside the module.
- A failed submit is shown by what failed: a data error (wrong credentials, weak password, email in use...) stays as text or a field error on the screen, with the `alert` role; `network` opens the shared "Sin conexión" dialog (`PConnectionError`) and `unknown` (what the backend answers when it fails) opens "Algo ha fallado", both with "Reintentar" / "Cancelar" and what was typed kept (`AuthSubmitErrorDialog`, `submitErrorKind`). There is no connection text of its own: it comes from `ui-components`.
- `example/` is an Expo showcase running against the mock. Build: `npm run build` inside the module.
- Architecture rule: `.claude/rules/auth-module-architecture.md`; scaffold new auth modules with the `create-auth-module` skill.

### `modules/data/api-client`

Single `fetch` wrapper that every feature uses to reach the backend: `createApiClient({ baseUrl, getAccessToken })` returns `request<T>(path, { method, body })`. It sends the access token as Bearer, parses JSON and maps every failure to an `ApiError` with a stable `code` (it reads both backend error shapes, `error` and `message`). It gives up on a request with no answer after 15 s (read) or 25 s (write) and fails it as `network`. It does not depend on `auth-flow`: the host passes `() => authService.getAccessToken()`. The 401 retry and the backoff on 5xx are not built yet (see its README).

- Tests: `npm test` inside the module. Build: `npm run build`.

### `modules/platform/secure-storage`

React Native TurboModule with native code inside (`android/` in Kotlin; `ios/` will be added with the iOS host). It exposes `secureStorage` with `getItem`, `setItem` and `removeItem`: values are encrypted with an AES-GCM key that never leaves the Android Keystore and kept in private SharedPreferences. It is generic and does not depend on `auth-flow`.

- `src/NativeSecureStorage.ts` is the contract: codegen turns it into the native base class that the Kotlin module extends. `src/index.ts` exports `secureStorage` and the `SecureStorage` type.
- The host links it by depending on it (autolinking registers the package); it needs no Gradle change.
- Keys are shared by every module that uses the store, so they carry a module prefix (`auth.session`).
- `auth-flow` does not import it: it declares a `KeyValueStore` port, and the host passes `secureStorage` to `new SecureSessionStorage(...)`.
- Build: `npm run build` inside the module.

### `modules/platform/product-scanner`

React Native Fabric component with native code inside (`android/` in Kotlin; `ios/` will be added with the iOS host). `ProductScannerView` shows a live camera preview (CameraX) and emits `onBarcodeScanned` for EAN-13/EAN-8/UPC-A/UPC-E read with the bundled ML Kit model. Text recognition (expiration dates) comes later as a second analyzer. It is generic and does not depend on `feature-home`. It also handles the camera permission (`useCameraAccess`: access, ask again, open the settings) and tells apart the errors that stop the scanning (`onFailure`).

- `src/ProductScannerViewNativeComponent.ts` is the contract that codegen turns into the native view manager interface.
- The host links it by depending on it; it needs no Gradle change.
- Build: `npm run build` inside the module. Tests: `npm test` (Jest, for the permission translation and the error classification).

### `modules/platform/date-picker`

React Native TurboModule with native code inside (`android/` in Kotlin; `ios/` will be added with the iOS host). It exposes `datePicker.pick({ initialDate, maxDate })`, which opens the framework `DatePickerDialog` in Spanish and resolves the chosen day as `YYYY-MM-DD`, or `null` when the user cancels. It is generic and does not depend on `feature-home`; `feature-home` declares a `DatePicker` port for it and the host connects both. See its `README.md`.

- `src/NativeDatePicker.ts` is the contract that codegen turns into the native base class.
- The host links it by depending on it; it needs no Gradle change.
- Build: `npm run build` inside the module.

### `modules/feature/feature-side-menu`

Side menu in React Native + TypeScript, built with `react-native-builder-bob` like the other modules. One component, `SideMenu` (`isOpen`, `userName`, `onClose`, `onSignOutPress`): a panel that slides over the current screen inside a `Modal`, with no drawer library. It shows the avatar with the initial, the user's name and **Cerrar sesión**; more options will be added later, which is why it is named after the menu and not after the account. It depends on neither `auth-flow` nor other features: the host passes the name and the action. `feature-home` only emits `onMenuPress` from its header; the host connects both in `HomeRoot`.

- `example/` is an Expo showcase that opens the menu without the host.
- Architecture rule: `.claude/rules/feature-module-architecture.md`.
- Build: `npm run build` inside the module. Tests: `npm test`.

### `modules/feature/feature-home`

Home feature in React Native + TypeScript, built with `react-native-builder-bob` like the other modules.

**Boundary and navigation**
- The app is a brownfield migration, so a feature is one embeddable entry point for the native host: `HomeNavigator` owns its internal navigation (React Navigation, `native-stack` + `bottom-tabs`, in its own `NavigationContainer` inside a `NavigationIndependentTree`) and the host does not know the routes.
- The native dependencies of navigation are peer dependencies that the host installs.

**Folders (`src/`)**
- `screens/<Screen>/`: one folder per screen. `domain/`: `product/`, `repository/` and `actions/` (pure functions with Jest tests, `npm test` inside the module). `ports/`: device capabilities the host provides.
- `state/`: `ProductsProvider` shares the state through context; `useProductList` reads (load, filter, refresh, pages) and `useProductChanges` writes (add, update, remove), and `FavoritesProvider` keeps and writes the favorites.

**Data**
- It comes through a `ProductRepository` port (in `domain/repository/`) that the host passes to `HomeNavigator` as a prop. The in-memory mock lives in `src/testing/` and the host adapts the backend products in `src/home/` (`ApiProductRepository` over `api-client`; including the optional `favorites` over `/favorites`).
- The list is paginated and filtered by the backend (`GET /products` with `cursor`, `q` and `category`; the end is `nextCursor == null`, never a short page), with infinite scroll and a debounced search.
- A failed repository call rejects with an error that carries a `code` (`offline`, `unauthorized`, `server`, `not-found`, `conflict`, `unknown`; the `ProductRepositoryError` shape; `conflict` is the favorites limit), which the screens turn into a message; the host adapter maps the `api-client` errors to those codes.

- A call that fails with `unauthorized` (an expired session) is seen in one place, `notifyOnUnauthorized`, which wraps the repository inside `HomeNavigator`. If the host passes `onSessionExpired`, the feature shows a `PDialog` `notify` ("Tu sesión caducó", one button, "Iniciar sesión"; outside taps and back do nothing) and the button emits that event. The host answers by signing out (`auth.signOut`), which reuses the `signedOut` host event and takes the user to the login; what was typed is lost.

**Screens**
- Products list, built from the design: search, category chips, products grouped into "Por caducar" (10 days or less) and the rest (the expired have their own tab), favorite star and add button. It has an empty-pantry state that tells "no current products" from "nothing stored" when only expired products exist, pull to refresh that keeps the list on a failure, and the list error in the container that fits (`ListError`): with products, a `PBanner` `warning` above the list (with the connection text from `connectionErrorCopy` when offline); with nothing to show, `PConnectionError` `notice` for no connection and a `PErrorState` "Algo ha fallado" for a server failure (invalid session: a banner with no retry); a failed "load more" says why in the list footer. Favorites (kept by barcode) show only when the repository has `favorites` (`list`, `add`, `remove`), which the host does: `FavoritesProvider` holds the one set of barcodes, so every star of a product changes at once; a change shows right away and is undone with a `PBanner` if it fails (the 50 limit has its own text). Only products with a barcode have a star. The Favorites tab lists them with their stock and one badge (expired, out of stock or the nearest expiration), in the order the repository gives; it reads again on every visit keeping the list. A row opens a `PBottomSheet` with its items (`listLots` reads every page of the pantry, the backend has no filter by barcode) or, with none, the add form filled in (`AddProduct` takes `prefill`). Removing a star there hides the row at once and offers "Deshacer" in the `PToast`. The tab bar is always visible: "Despensa" and "Caducados" (an expired product shows a dot on its icon). "Caducados" lists the products before today, latest first, paginated, and they can only be removed (confirmation in a `PDialog`, `PToast` on success, an error dialog on failure); the tab's "···" menu removes the ones on screen at once ("Eliminar productos", in steps of 25 with progress). Both lists come from `ProductRepository.list` with `scope` (`expired` or `current`) and the device day.
- Add product: name, number of packages, date, a "Marcar como favorito" row under the barcode (off without one; saved with the product through `favorite: true`, or without it at the limit), a category field (default "Otros") that opens a bottom sheet, and a "Detalles del producto" table (Envase, Contenido) whose rows open their own sheet; the submit button stays fixed at the bottom. Sheet changes apply only on choosing an option, "Listo" or "Quitar". Date typed as DD/MM/YYYY or chosen in the system calendar (a past date or today shows an informative `PBanner` under the field, however it was entered). The calendar is optional: it is offered when the host passes a `datePicker`, a port with only `pick`; the feature never imports `date-picker`. Validated in `domain/actions/productForm.ts`; creates through `ProductRepository.create`.
- Barcode scan (optional, in the add form): offered when the host passes a `barcodeScanner`, a port with only the camera view and its permission; the scanning screen belongs to the feature. The port hands over each code with its format; the feature validates it and expands a UPC-E (`domain/actions/gtin.ts`, same rule as the server), and the 14-digit GTIN travels in `ProductDraft.barcode`, is sent to the backend and comes back in `Product.barcode`.
- Edit mode, opened from the header "more" menu (`PMenu`, "Editar despensa"): changes the number of packages or marks products for removal, on the products already loaded. Pending edits are pure functions in `domain/actions/editChanges.ts` and leaving with unsaved edits asks first. Saving calls `ProductRepository.updateQuantities` and then `remove` (two all-or-nothing bulk calls, `PATCH /products` and `POST /products/batch-delete`, in groups of up to 25).

**Working on it**
- `example/` is an Expo showcase that renders `HomeNavigator` without the host.
- Architecture rule: `.claude/rules/feature-module-architecture.md`.
- Build: `npm run build` inside the module.

### `apps/host-android`

Native Android app organized as a brownfield host: native destinations that each show one React Native root, registered by name in `index.js`. `AuthActivity` is the launcher and shows `AuthRoot` (the auth flow, which restores the session first). When the session is open it reports `signedIn` and the `NavigationCoordinator` starts `HomeActivity`, which shows `HomeRoot` (`feature-home`), and finishes the previous activity, so back from the home leaves the app. `HomeRoot` reports `signedOut` when the session ends and the coordinator returns to the login. Roots report to native through `HostEvents`, a TurboModule the host owns (`report(event)`; the events are defined in `HostEvent.kt` and `src/native/hostEvents.ts` and must change together). Every root is a separate React tree, so they share one `AuthService` instance built in `src/auth/sharedAuthService.ts`. `HomeRoot` passes `feature-home` its barcode scanner (`src/scanner/barcodeScanner.tsx`, which only connects the port to `product-scanner`) and the `date-picker` module as its calendar (the module already has the shape of the port), and composes `feature-home` with `feature-side-menu`: the home's menu button opens the side menu, which signs out. The host consumes `ui-components`, `auth-flow`, `secure-storage`, `api-client`, `feature-home`, `ui-animation`, `feature-side-menu`, `product-scanner` and `date-picker` (dependency `^1.0.0`, linked by the npm workspace). `HomeRoot` builds one `api-client` (with `authService.getAccessToken`) and the product repository from the `api.baseUrl` setting in `local.properties` (https only, refused otherwise); the mapping of backend products is in `src/home/productMapping.ts` with Jest tests (`npm test` in that folder). Metro is started with `npm start` in that folder. Both activities declare `android:configChanges="keyboard|keyboardHidden|orientation|screenSize|screenLayout|smallestScreenSize|uiMode|fontScale|density|locale|layoutDirection"` (the usual React Native set plus font scale, density, language and layout direction): Android does not recreate them when the phone rotates or the user changes the keyboard, the theme, the font size, the display size, the language or the text direction, and React Native adapts the layout itself. Without it, rotating recreated the activity and `react-native-screens` crashed with `Screen fragments should never be restored`, closing the app and losing what the user had typed.

The host applies the React Native Gradle plugin, so `react-android` and `hermes-android` take their version from `package.json`, and it runs on the New Architecture. The plugin needs a JDK 17 installed (for example in `~/.jdks`); the toolchain is Gradle 9.0.0 and AGP 8.12.0.

To run the host, use the scripts in `scripts/host/` (skill `run-host`), never the steps by hand: `npm run host:prepare` rebuilds the module `lib/` folders that are stale (the host serves them, not `src/`), installs and launches the app, `npm run host:release` builds the signed release APK (signing comes from the git-ignored `keystore.properties`; see the root `README.md`), `npm run host:metro` starts Metro with a clean cache and `npm run host:metro:stop` stops it. Stop only what you started.

## Stack

- React 19.1 + React Native 0.82 across the root, the host and the modules (`upgrade-react-native` skill to bump them). The Expo example apps pin their own, older versions and set the minimum the `peerDependencies` declare.
- `react-native-screens` is pinned to 4.25.x by `overrides` in the root `package.json`: 4.26+ needs React Native 0.84.
- TypeScript
- Android: Gradle (Kotlin DSL)

## Conventions

- ESLint (`eslint.config.mjs`): `npm run lint` at the root checks TypeScript, the rules of hooks, unused variables and imports, and the 300-line file limit of `clean-code.md` (exempt: tests, `testing/`, `strings.ts`, `theme/`, `iconShapes.ts`). The `pre-commit` hook in `.githooks/` runs it on the staged files.
- Prettier: semicolons, single quotes, `trailingComma: es5`, 80 columns, 2 spaces.
- UI component names carry their library's prefix: `P` in `ui-components`, `M` in `ui-animation`.
- Commits in English, short messages in past tense ("Added PLink").
- Project-specific rules and skills live in `.claude/rules/` and `.claude/skills/`.
