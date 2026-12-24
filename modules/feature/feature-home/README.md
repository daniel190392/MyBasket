# feature-home

Home feature for React Native: the product list with expiration dates, adding and editing products, and the favorites (hidden until the repository supports them). It is one embeddable unit for a native host: the host opens it, and the feature owns its internal navigation (tabs plus pushed screens), so the host does not know the routes.

Architecture rule: `.claude/rules/feature-module-architecture.md`.

## Structure

```
src/
  index.ts          public API: HomeNavigator and the ProductRepository, BarcodeScanner and DatePicker ports
  navigation/       HomeNavigator (container, stack, tabs) and typed param lists
  screens/          one folder per screen, their strings and the label helpers
  components/       the pieces of the lists (product rows, section header, load-more footer)
  ports/            BarcodeScanner (the camera) and DatePicker (the system calendar)
  state/            ProductsProvider and useProducts (products shared by the screens)
  domain/           Product, expiration status, filtering, grouping and the port
  testing/          in-memory repository with `failNext` and `holdNext` for tests, and `renderProducts` (not exported, not built)
```

## Navigation

```
HomeNavigator            NavigationIndependentTree > NavigationContainer
└─ Stack (native-stack)
   ├─ Tabs (bottom-tabs)
   │  ├─ Products
   │  └─ Favorites      only with `favorites`
   ├─ AddProduct         pushed with a back header
   └─ EditProducts       pushed with "Cancelar" instead of the back arrow
```

The native dependencies of navigation (`react-native-screens`, `react-native-safe-area-context`) are peer dependencies: the host installs them and autolinking registers them.

## Usage

```tsx
import { HomeNavigator } from 'feature-home';

<HomeNavigator productRepository={productRepository} />;
```

`productRepository` implements the `ProductRepository` port (`list`, `create`, `updateQuantities`, `remove` and, optionally, `favorites`). The host provides the adapter; switching the data source never touches a screen. `onMenuPress` is the event the feature sends out: the host decides what the menu is. Without it there is no menu button. `onSessionExpired` is the other: when a call fails because the session is no longer valid, the feature shows a one-button notice ("Tu sesión caducó") and, on its button, emits this event so the host takes the user to the login. Without it the screens only show the message of the failed call.

`barcodeScanner` is an optional port for the camera (`BarcodeScanner`): a `Camera` view that calls `onBarcodeScanned({ value, format })` (the digits and the format the camera recognised, `EAN_13`, `UPC_E`...) or `onFailure()`, and a `useCameraAccess` hook with the permission (`access`, `requestAccess`, `openSettings`). It must be a stable object. The scanning screen, with its states and texts, belongs to the feature. With the port, the add form offers an optional "scan barcode" button; without it there is no button. The rules live in the feature (`domain/actions/gtin.ts`, the same as the server's `lib/gtin.ts`): a misread (wrong check digit) is ignored and the camera keeps looking, a UPC-E is expanded to its UPC-A (only the app knows the format; typed or format-less eight digits are an EAN-8), and the draft carries the 14-digit GTIN in `ProductDraft.barcode`, which the host sends and reads back as `Product.barcode`. The example uses `testing/FakeBarcodeScanner`.

`datePicker` is an optional port for the system calendar (`DatePicker`): `pick({ initialDate?, maxDate? })` resolves the chosen day as `YYYY-MM-DD`, resolves `null` when the user cancels and rejects when the calendar cannot be shown. The platform `date-picker` module already has this shape, so the host passes it as it is. With the port, the date field of the add form shows a calendar button that opens on the typed date (today when it is empty or not a valid date) and does not let choose beyond today plus ten years; a day chosen there goes through the same checks and the same expiry warning as a typed one. Without the port the date is only typed and there is no button. If the calendar fails to open, the typed date stays as it was. The example and the tests use `testing/FakeDatePicker`.

## State tests

`state/__tests__` tests the products state through `ProductsProvider` and `useProducts` (rendered by `testing/renderProducts`), so the tests do not depend on how the state is split into hooks. They use `@testing-library/react-native` and `react-test-renderer` (development only) and the `react-native` Jest preset. That preset mocks `prettier`, which is not installed, so `jest.config.js` maps it to `testing/prettierStub.js`: do not use inline snapshots here. `InMemoryProductRepository.failNext(method, error)` makes the next call reject, and `holdNext(method)` keeps it waiting until the test settles it, to make an answer arrive late.

## Domain

Pure functions in `src/domain`, tested with Jest (`npm test`). Anything that depends on the current date receives it as an argument. The folder is split into `product/` (the entity and its expiration), `repository/` (the data port and its errors) and `actions/` (the rules for listing, adding and editing).

- `expirationStatus(product, now)`: `expired`, `soon` (`EXPIRING_SOON_DAYS`, 10 days or less) or `ok`, from calendar days, so the time of day does not matter.
- `filterProducts`: by category and by name, ignoring case and accents. The real backend does this on its side; the in-memory mock uses it.
- `toListRequest`, `appendPage`, `isFilterActive`: the request for a filter and a page, adding a page without repeating products, and whether a filter is set.
- `groupByExpiration`: expired, expiring soon and the rest, each sorted by date.

## Example

`example/` is an Expo showcase that renders `HomeNavigator` on its own, without the host app, so the module can be tried independently. It imports the module from `../src`. Its `metro.config.js` resolves `react-native-screens` and `react-native-safe-area-context` from the example, which Expo pins to the versions its runtime ships.

```
cd example
npm install
npm start
```

## Status

The products screen follows the design: search, category chips, products grouped by expiration into "Por caducar" and the rest (the last loaded section shows "N+" while more pages remain), favorite star and the add button. The product icon is the initial of its name until there are category illustrations. The add product screen is a form short enough to see without scrolling: name, number of packages, expiration date, a category `PSelectField` (default "Otros", options in a `PBottomSheet`) and the `DetailsTable` with the optional packaging and content of each package, each edited in its own sheet (the content sheet does not close with a size without unit or the reverse). The button is fixed below the scroll, and a failed submit scrolls to the first field with an error. The date is DD/MM/YYYY in a `PDateField`, which writes the slashes, checks that the day exists and is not after today plus ten years (`latestExpirationDate`), and hands the form the date as `YYYY-MM-DD`) validated by pure functions in `domain/actions/productForm.ts`; the photo of the design waits for the camera module. A date before today shows a `PBanner` under the field ("ya está caducado y se guardará en Caducados") and today's date another one ("caduca hoy"); both only inform, adding stays possible, and the form scrolls enough to show the box when it appears (`useFieldPositions`). The products can be edited from the header menu: the edit mode changes the number of packages of each product and marks products for removal, and one save applies everything, and leaving with unsaved edits asks first in a `PDialog` ("Seguir editando" is the main action; tapping outside or going back does the same) (the backend takes the counts and the removals as two all-or-nothing bulk calls). The header has "Cancelar" (a `PLink`, with its own title so it is not glued to it) in place of the back arrow; it goes back like the system button, so the same dialog protects unsaved edits. Each row is compact, two lines and no initial (about 94 dp, six rows on a 2400 px screen): the name and its expiration, then − count + and the trash, a `destructive` `PIconButton`; a row with a changed count shows a bar on its left edge. A count that reaches 0 with − is not saved as 0: the product is marked for removal like with the trash ("Se eliminará al guardar" with "Deshacer", counted once, and the screen reader announces it), and "Deshacer" gives back the saved count (`setCount` and `toggleRemoval` in `editChanges`, so the request never carries a count of 0). With pending edits a line above the save button says "N cambios pendientes · Se aplican todos a la vez al guardar"; a failed save opens the error dialog (below). While the first page of a list loads (pantry and expired) it shows `ListSkeleton`: five placeholder rows shaped like a product row, built with `MSkeleton` from `ui-animation` (a peer dependency the host installs), announced once to the screen reader as "Cargando productos". The list keeps its side margin and gap, so the real rows replace it without a jump. The list is paginated: `list` takes a cursor, the search text and the category, and returns a page with `nextCursor` (`null` is the only end). The search waits 300 ms after typing, a new filter starts the list again from the first page, and the next page loads when the end of the list is near, in the edit mode too. A search without matches names the term and offers to clear it. After adding a product the form leaves a confirmation in `ProductsProvider` (`postNotice`); the list takes it when it is back in front (`takeNotice`), shows the `PToast` "Producto añadido" above the add button, scrolls to the new product and highlights it while the toast lasts. A failed add posts nothing. Saving the edit mode leaves "Cambios guardados" the same way, with no product to highlight. Favorites are products kept by barcode, shared by every item with that code. They show only when the repository has `favorites` (`FavoritesRepository`); otherwise there is no star, no form row and no Favorites tab. The tab (`screens/Favorites`) shows each one with its stock and a single badge, in the order of the repository, and reads again on every visit keeping the list; a failed read is never shown as "no favorites". A row opens its items in a `PBottomSheet` (`listLots` reads every page of the pantry, since the backend has no filter by barcode) or, with no items, the add form filled with its detail; its star removes it at once, with "Deshacer" in the `PToast`. `FavoritesProvider` keeps the set of barcodes: a star changes at once, writes of one barcode go in order, and a failed one is undone and explained above the list. Stars appear once the favorites are read. In the add form the star is saved with the product in one call (`ProductDraft.favorite`); at the limit of 50 the product is saved without it and the list says why. The tab bar is always visible with "Despensa" and "Caducados": the pantry lists only the products that expire today or later (`scope: { kind: 'current', today }`) and "Caducados" the ones before today, latest first (`kind: 'expired'`), both with the day on the device, and `useToday` starts them again when the app returns on another day. The dot on the "Caducados" icon shows when the expired list loaded with any product (it refreshes when the app returns to the front, after adding an expired product and after removing one); a failed load shows no dot. An expired product can only be removed: the trash button asks in a `PDialog`, then shows "Producto eliminado" in a `PToast`, or, if it fails, the error dialog. The "···" menu of the tab has "Eliminar productos", which removes the expired products that are on screen, not all of them: the confirmation `PDialog` gives the exact count and, when more pages remain, says that the unloaded ones are not removed. It removes in steps of 25 (what the backend takes per call, all-or-nothing each), one after another with a short pause, showing "Eliminando N de M…" in a `PBanner`; a step answered with `404 Products not found: <ids>` (products already deleted on another device) drops those ids and sends the rest, and counts them as removed (the host adapter puts the ids in `ProductRepositoryError.missingIds`); a `server` failure repeats the step twice after 2 s and 4 s (`removeInChunks`) and, if it still fails, stops and opens the error dialog, whose detail says how many were removed; "Reintentar" repeats the removal over what is left, without asking again. **Errors of a submit** (add product, save the edit mode, remove expired) are one dialog, `SubmitErrorDialog`: "Sin conexión" (`PConnectionError`, shared identity) for `offline` and "Algo ha fallado" (`PDialog` `confirm`) for the rest, with "Reintentar" / "Cancelar" and a detail about what the user was doing; what was typed stays. The add detail warns that the product may have been saved after all (`POST /products` is not idempotent). An expired session (`unauthorized`) has its own dialog and a `not-found` when saving the edit mode is a `PToast` that refreshes the list and drops the edits of products that are gone. The action is off while the list is not loaded or is empty. When the pantry is empty but something is expired, it says "No tienes productos vigentes" and offers "Ver caducados" (the search is not applied to the expired). An expired product added from the form posts "Producto añadido a Caducados" and does not scroll or highlight.

## Build

`npm run build` inside the module.
