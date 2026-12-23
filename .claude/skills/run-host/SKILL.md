---
name: run-host
description: Prepare and run the Android host app against the real backend with the host scripts (rebuilds stale module libs, installs, launches, starts Metro with a clean cache). Use when asked to run the host, to check a change in the real app, or to take host screenshots.
---

# Run the Android host

The host consumes the modules from their built `lib/`, so after any `git pull` or change in a module the old build is served unless it is rebuilt. The scripts in `scripts/host/` do it for you. Run them from the `MyBasket/` root.

## Steps

1. Tell the user before starting the emulator or navigating the app.
2. Use the Pixel_9 emulator (never the Pixel_7). Start it if none is connected: `"%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe" -avd Pixel_9` in the background, and wait until `adb devices` lists it and `sys.boot_completed` is `1`.
3. `npm run host:prepare`: rebuilds only the modules whose sources changed (and the modules that consume them), builds and installs the debug app, sets `adb reverse` and launches it. It ends. The first run rebuilds everything because there are no stamps yet.
4. `npm run host:metro`: starts Metro with a clean cache in the background and prints its PID. The first bundle after a clean cache takes about a minute.
5. Drive the app and take screenshots with `adb`, as `role-front` says.

## When you finish

Stop only what you started: `npm run host:metro:stop` for Metro and `adb emu kill` for the emulator. Say so.

## Notes

- Requirements: `apps/host-android/local.properties` (see `local.properties.example`), a JDK 17 (the script finds `JAVA_HOME`, Android Studio's bundled one or `~/.jdks`) and the Android SDK.
- Port 8081 busy: the script says so and does not start. Stop the other Metro first.
- The scripts never write `local.properties` or any secret.
- Unit tests of the scripts: `npm run test:scripts`.
