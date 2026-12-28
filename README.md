# MyBasket

A household supplies basket: keep track of the products you have in stock and their expiration dates, so nothing goes bad.

MyBasket is a **personal engineering project** built to explore how a mobile product is architected when React Native and native code have to live together. The product is intentionally small; the value is in the architecture, the engineering practices and the way AI tooling is used to build it.

![MyBasket demo](docs/media/demo.gif)

![Screens of the app](docs/media/screens.png)

## At a glance

| Area                 | What it demonstrates                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Architecture         | Monorepo of independent modules designed to be split into separate repositories, embedded in a native host app                                   |
| React Native         | React 19 + React Native 0.82 on the **New Architecture**, TypeScript, **TurboModule** with codegen, React Navigation inside an embedded feature  |
| Native Android       | Kotlin host app, Gradle Kotlin DSL, React Native Gradle plugin, Android Keystore (AES-GCM) encryption                                            |
| Design               | Ports and adapters, a design system with its own showcase app, pure domain rules, strict module boundaries                                       |
| Networking           | A typed API client over `fetch` that attaches the access token, maps every failure to a stable error code and talks to a real serverless backend |
| Security             | Encrypted session storage, https-only backend, no cleartext in release, backup exclusions, password policy                                       |
| Quality              | More than 650 Jest unit and contract tests, typed errors, strict TypeScript, ESLint and Prettier, written clean-code rules                       |
| AI-assisted workflow | Claude Code with project rules and reusable skills versioned in the repo, plus a read-only security-audit subagent                               |

## What the app does

- **Authentication** against a real backend: sign in, sign up with email confirmation, password recovery and reset. The session is stored encrypted, restored at startup and renewed before the access token expires.
- **Product inventory** with expiration date tracking:
  - the pantry groups the products about to expire apart from the rest, with a search box and category filters, and the list is paginated by the backend;
  - expired products have their own tab, where they can only be removed, one by one or all the ones on screen at once;
  - an add form with validation (required fields, whole-number counts, real calendar dates), where each product has a number of packages, an optional packaging and the optional content of each package ("2 bottles · 1 l"); the date can be typed or picked in the system calendar;
  - an optional barcode scan in the add form, stored with the product as a normalized GTIN (it does not fill in the product data);
  - favorites, kept by barcode: a star on each pantry product with a code and a tab that shows their stock and expiration;
  - an edit mode, opened from a menu in the header, to change the number of packages of several products and remove others, applied with one save;
  - pull to refresh, empty states, and dialogs or banners that say why a call failed (no connection, server failure, expired session) and offer to retry when it makes sense.
- **Side menu** with the signed-in user and sign out.

The app talks to a separate serverless backend (a REST API behind API Gateway with Cognito authentication and DynamoDB), configured through `local.properties`.

## Architecture

The repository is an npm-workspaces monorepo. React Native screens and components are built as **reusable modules** that a **native host app** embeds. This is a **brownfield** setup: the native host owns the app and its navigation between screens, and React Native features are embedded one at a time, as happens when a company migrates an existing native app gradually instead of building a pure React Native app.

```
apps/
  host-android/          Native Android app (Kotlin + Gradle) that hosts React Native
modules/
  ui/
    ui-components/       Design system: tokens, theme and P-prefixed components
    ui-animation/        Animated components consuming the design tokens
  auth/
    auth-flow/           Login, sign up, recovery; session state; swappable backend
  data/
    api-client/          HTTP client: Bearer token, typed errors
  platform/
    secure-storage/      TurboModule: encrypted key-value storage (Kotlin native code)
    product-scanner/     Native camera view that reads barcodes (CameraX + ML Kit)
    date-picker/         TurboModule: native calendar dialog (Android DatePickerDialog)
  feature/
    feature-home/        Product list, expired, favorites, add and edit products, with its own navigation
    feature-side-menu/   Side menu with the user and sign out
```

Each folder under `modules/` is a **family** that is meant to become its own repository later, and so is each host. To keep that split cheap, packages depend on each other **by name and semver range** (never `file:` or relative paths across families), and nothing imports across families through relative paths.

```mermaid
flowchart TD
    Host["host-android (Kotlin)"]
    Home["feature-home"]
    Menu["feature-side-menu"]
    Auth["auth-flow"]
    Anim["ui-animation"]
    UI["ui-components"]
    Api["api-client"]
    Store["secure-storage"]
    Scan["product-scanner"]

    Date["date-picker"]

    Host --> Home
    Host --> Menu
    Host --> Auth
    Host --> Api
    Host --> Store
    Host --> Scan
    Host --> Date
    Host --> Anim
    Host --> UI
    Home --> Anim
    Home --> UI
    Menu --> UI
    Auth --> UI
    Anim --> UI
```

Arrows mean "depends on". Features, auth, data and platform modules never depend on each other: the host connects them through ports.

### Highlights

**`auth-flow`: ports and adapters behind a thin React layer.**
Layers are `domain` (types, typed `AuthError`, the `AuthProvider` and `SessionStorage` ports, validation), `data` (`RemoteAuthProvider`), `application` (`AuthService`, session reducer, `useAuth`) and `presentation` (screens and flows). The backend and the storage sit behind interfaces, so the mock and the real service are interchangeable with a one-line change in the host. A shared **contract test suite** runs against both the mock and the remote provider so they cannot drift apart. `AuthService` is plain TypeScript, so non-React code can ask it for a fresh access token.

**`api-client`: one place to talk to the backend.**
A single `fetch` wrapper that every feature uses. It attaches the access token, serializes and parses JSON, and turns every failure into an `ApiError` with a stable code (`unauthorized`, `not-found`, `conflict`, `validation`, `network`, `server`, `unknown`), reading both error shapes the backend returns. A request with no answer is abandoned (15 s to read, 25 s to write) and reported as `network`. It does not depend on `auth-flow`: the host injects a `getAccessToken` function.

**`secure-storage`: a TurboModule with native code inside.**
A typed TypeScript contract feeds React Native codegen, which generates the native base class that the Kotlin module extends. Values are encrypted with an AES-GCM key that never leaves the Android Keystore. It is generic and does not depend on `auth-flow`: the host injects it into the auth module through a `KeyValueStore` port.

**`ui-components`: a design system as a library.**
Theme tokens (colors, spacing, typography, borders, shadows, motion) and `P`-prefixed components (`PButton`, `PCard`, `PBadge`, `PInput`, `PLink`, `PIcon`, `PChip`, `PFab`, `PIconButton`, `PMenu`, `PToast`, `PDateField`, `PDialog`, `PBanner`, `PErrorState`, `PConnectionError`, `PSelectField`, `PBottomSheet`, `POptionList`), built with `react-native-builder-bob` for ESM and CommonJS with generated types, and documented by an Expo showcase app.

**`feature-home`: an embeddable feature with its own navigation.**
One entry point (`HomeNavigator`) that owns a stack with tabs in its own React Navigation container, so the host does not know its routes. It does not depend on `auth-flow` or on other features; initial data comes in as props and leaving the feature is an event. The data comes through a `ProductRepository` port, and the rules (expiration status, grouping, filtering, form validation, the pending edits of the edit mode) are pure functions with unit tests. A failed repository call rejects with an error that carries a code, which the screens turn into a dialog, a banner or a message. The architecture rule behind it records the references it is based on (React Native brownfield guidance, React Navigation docs and real feature-based apps) and the gaps no reference covered.

**`feature-side-menu`: a menu without a drawer library.**
A panel that slides over the screen, drawn in a `Modal` with `Animated` and the native driver, so it needs no navigation library and no native dependency. It receives the user's name and the sign out action as props, and the home only emits an event when its menu button is pressed: the host connects the two.

**`host-android`: a native host that opens React Native features.**
The native host owns navigation: `AuthActivity` shows the React Native login and, when the session opens, the coordinator moves to `HomeActivity`, which shows `feature-home` together with the side menu. Each destination is its own React Native root, registered by name, and they share one `AuthService` instance. The roots report `signedIn` and `signedOut` to native through a host-owned TurboModule. The host also holds the adapter that maps the backend's products to the home's model and its errors to the home's error codes, and it reads the backend addresses from the git-ignored `local.properties`.

## Tech stack

- **TypeScript**, **React 19**, **React Native 0.82** (New Architecture, Hermes)
- **Kotlin**, Gradle (Kotlin DSL), Android Gradle Plugin 8.12, JDK 17
- **Jest** for unit and contract tests, **Expo** for the component showcase apps
- **React Navigation** (`native-stack`, `bottom-tabs`) for the navigation inside a feature
- **react-native-builder-bob** to build the libraries, **Metro** configured for the monorepo
- **Android Keystore** for encryption at rest

## Engineering practices

- **Security by default.** Release builds disable cleartext traffic; the remote provider and the API client require an `https` endpoint; the encrypted session is excluded from Android backups; the React Native dev menu activity only exists in debug builds; an invalid configuration is reported on screen instead of crashing; credential and signing files are git-ignored; Keystore failures map to typed errors; a password policy is enforced on sign up; unconfirmed accounts cannot be pre-hijacked by resending sign up. Secrets never live in the repository, and every commit is checked for them first.
- **Session handling.** The session is restored at startup and renewed when the access token is about to expire, with a safety margin.
- **Typed errors end to end.** A transport failure becomes an `ApiError`, the host adapter turns it into a code the feature understands, and the screen shows what fits that cause, without any layer inspecting error strings.
- **Tested logic.** Domain rules, adapters and the session logic have unit tests, and the host adapter and the mapping of backend data are tested without a device. The flows were also checked end to end on an emulator against the real backend, including failures such as a cut network.
- **Documented decisions.** Module READMEs record _why_ a design was chosen, what it costs and when something simpler would be enough.
- **Clean code as a written rule.** Intent-revealing names, small single-purpose units, no dead code, no magic values, explicit error handling.
- **Small, reviewable changes.** One branch and pull request per task, with short past-tense commit messages.

## Working with AI

AI is treated as a team member that has to follow the project's engineering standards, not as an autocomplete. The setup is versioned in `.claude/`, so anyone cloning the repository gets the same behavior.

- **Project instructions** (`CLAUDE.md`): the product, the structure, the stack and the conventions the assistant must respect.
- **Architecture and quality rules** (`.claude/rules/`): clean code, auth-module architecture, feature-module architecture, design-system architecture, Kotlin/Android, React Native/TypeScript, the host boundary, Swift/iOS, security and git. Rules are scoped to the paths they apply to, so each one only loads when relevant.
- **Reusable skills** (`.claude/skills/`): repeatable workflows packaged as instructions.
  - `create-auth-module` scaffolds a new auth module that follows the architecture.
  - `create-design-system-module` scaffolds a new UI library.
  - `upgrade-react-native` bumps React Native across the monorepo and verifies the Android host with a script.
  - `run-host` prepares and runs the Android host with the `host:*` scripts.
- **Specialized subagent**: an independent, read-only security auditor that checks the whole repository against the project's security rules and OWASP MASVS and reports unmet controls with `path:line` evidence. It never edits files; its findings drive the hardening commits. It is kept outside this repository.
- **Guardrails.** The assistant works on branches and opens pull requests; merging or pushing to `main` needs explicit authorization, and a command guard hook plus git hooks block the riskiest commands. It scans every commit for secrets and never writes credentials into code or configuration.

The result is that the assistant accelerates the work while architecture, security and review decisions remain deliberate and verifiable. Using it well for a multi-module, multi-language codebase is part of what this project is meant to practice.

## Getting started

Requirements: Node.js, JDK 17, Android Studio with an emulator or a device.

```bash
npm install                      # installs every workspace

# Build a library (example: the design system)
npm run build --workspace modules/ui/ui-components

# Run the unit tests of a module
npm test --workspace modules/auth/auth-flow
npm test --workspace modules/feature/feature-home

# Run the Android host (with an emulator or device connected)
npm run host:prepare              # rebuilds stale module libs, installs and launches the app
npm run host:metro                # starts Metro with a clean cache in the background
npm run host:metro:stop           # stops that Metro by its PID
```

`host:prepare` rebuilds only the modules whose sources changed since their last build, and the modules that consume them, so the host never runs a stale `lib/`. It finds the JDK (`JAVA_HOME`, Android Studio's bundled one or `~/.jdks`) and `adb` on its own and fails with a message that says what is missing. It needs `apps/host-android/local.properties` and never writes it. The scripts live in `scripts/host/`; their tests run with `npm run test:scripts`. You can still start Metro by hand with `npm start` in `apps/host-android` and build from Android Studio.

Copy `apps/host-android/local.properties.example` to `local.properties` and fill in the authentication client and endpoint and the API base URL of your backend; that file is git-ignored. The UI, auth and feature modules each have an `example/` showcase app (Expo) that can be run independently, for example the home feature on an in-memory repository:

```bash
cd modules/feature/feature-home/example
npm start
```

### Release APK

A release APK carries the JavaScript inside, so it runs without Metro. It is signed with your own key, which is never versioned:

1. Create the keystore once, outside the repository (`keytool` comes with the JDK; it asks for the password):

   ```bash
   keytool -genkeypair -v -keystore <path>/mybasket-release.jks -alias mybasket -keyalg RSA -keysize 4096 -validity 10000
   ```

2. Copy `apps/host-android/keystore.properties.example` to `apps/host-android/keystore.properties` and fill it in.
3. Run `npm run host:release`. It rebuilds the stale module libs and writes `apps/host-android/app/build/outputs/apk/release/app-release.apk`.

Back up the keystore and its password: an update signed with another key cannot be installed over the app. The APK points to the backend set in `local.properties`. Use the script rather than `gradlew assembleRelease`: React Native 0.82 fails to bundle with the Gradle configuration cache, which the script turns off.
