#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SetupError, findAdb, findJdk, readLocalProperties } from './environment.mjs';
import { METRO_PORT, isPortInUse, reverseMetroPort, startMetro, stopMetro } from './metro.mjs';
import {
  STAMP_FILE,
  findStaleModules,
  fingerprint,
  modulesInBuildOrder,
  readStamp,
  readWorkspaceModules,
} from './modules.mjs';
import { run } from './run.mjs';

const REPOSITORY_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HOST_DIRECTORY = join(REPOSITORY_ROOT, 'apps', 'host-android');
const STATE_DIRECTORY = join(REPOSITORY_ROOT, 'scripts', 'host');
const LAUNCH_ACTIVITY = 'io.github.daniel190392.mybasket/.AuthActivity';
const RELEASE_APK = join(HOST_DIRECTORY, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const EXIT_FAILURE = 1;
const EXIT_USAGE = 2;
const EXIT_SETUP = 3;
const GRADLE_WRAPPER = join(HOST_DIRECTORY, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');

function log(message) {
  console.log(`[host] ${message}`);
}

function requireDevice(adbPath) {
  const devices = run(adbPath, ['devices'], { capture: true })
    .split(/\r?\n/)
    .slice(1)
    .filter((line) => line.trim().endsWith('device'));
  if (devices.length === 0) {
    throw new SetupError('No emulator or device is connected. Start one and run the command again.');
  }
  if (devices.length > 1 && !process.env.ANDROID_SERIAL) {
    throw new SetupError(
      'More than one emulator or device is connected. Disconnect the others or set ANDROID_SERIAL to the one to use.',
    );
  }
}

function rebuildStaleModules() {
  const workspaceModules = readWorkspaceModules(REPOSITORY_ROOT);
  const hostManifest = JSON.parse(readFileSync(join(HOST_DIRECTORY, 'package.json'), 'utf8'));
  const modules = modulesInBuildOrder(hostManifest, workspaceModules);
  const stale = findStaleModules(modules, workspaceModules, fingerprint, readStamp);

  if (stale.length === 0) {
    log('Every module build is up to date.');
    return;
  }
  log(`Rebuilding: ${stale.map((module) => module.name).join(', ')}`);
  for (const module of stale) {
    const currentFingerprint = fingerprint(module.directory);
    run('npm', ['run', 'build'], { cwd: module.directory });
    writeFileSync(join(module.directory, STAMP_FILE), currentFingerprint);
  }
}

async function prepare() {
  const localProperties = readLocalProperties(HOST_DIRECTORY);
  const javaHome = findJdk();
  const adbPath = findAdb(localProperties);
  requireDevice(adbPath);

  rebuildStaleModules();

  log('Building and installing the debug app.');
  run(GRADLE_WRAPPER, ['installDebug'], { cwd: HOST_DIRECTORY, env: { JAVA_HOME: javaHome } });

  reverseMetroPort(adbPath);
  run(adbPath, ['shell', 'am', 'start', '-n', LAUNCH_ACTIVITY], { capture: true });
  log('App installed and launched.');

  if (!(await isPortInUse(METRO_PORT))) {
    log('Metro is not running: run "npm run host:metro" so the app can load its code.');
  }
}

function release() {
  readLocalProperties(HOST_DIRECTORY);
  const javaHome = findJdk();

  rebuildStaleModules();

  log('Building the signed release app.');
  // React Native 0.82 bundles with a task that the configuration cache rejects (it reads `project` while running).
  run(GRADLE_WRAPPER, ['assembleRelease', '--no-configuration-cache'], { cwd: HOST_DIRECTORY, env: { JAVA_HOME: javaHome } });
  log(`APK: ${RELEASE_APK}`);
}

async function metro() {
  const { pid, logPath } = await startMetro({
    hostDirectory: HOST_DIRECTORY,
    stateDirectory: STATE_DIRECTORY,
  });
  try {
    reverseMetroPort(findAdb(readLocalProperties(HOST_DIRECTORY, [])));
  } catch {
    log('Metro is up, but adb reverse failed: connect an emulator or device and run it again.');
  }
  log(`Metro running on port ${METRO_PORT} (PID ${pid}). Log: ${logPath}`);
  log('Stop it with "npm run host:metro:stop".');
}

async function metroStop() {
  const stopped = await stopMetro({ stateDirectory: STATE_DIRECTORY });
  if (!stopped) {
    log('No Metro started by this script was found.');
    return;
  }
  log(stopped.alreadyStopped ? `Metro (PID ${stopped.pid}) was already stopped.` : `Metro (PID ${stopped.pid}) stopped.`);
}

const COMMANDS = { prepare, release, metro, 'metro-stop': metroStop };

const commandName = process.argv[2];
const command = COMMANDS[commandName];
if (!command) {
  console.error(`Usage: node scripts/host/host.mjs <${Object.keys(COMMANDS).join('|')}>`);
  process.exit(EXIT_USAGE);
}

try {
  await command();
} catch (error) {
  console.error(`[host] ${error.message}`);
  process.exit(error instanceof SetupError ? EXIT_SETUP : EXIT_FAILURE);
}
