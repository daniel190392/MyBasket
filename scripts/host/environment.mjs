import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const REQUIRED_PROPERTIES = ['auth.clientId', 'auth.endpoint', 'api.baseUrl'];
const MINIMUM_JAVA_MAJOR_VERSION = 17;
const IS_WINDOWS = process.platform === 'win32';

export class SetupError extends Error {}

/** Parses a .properties file. Android Studio escapes `:` and `\` in sdk.dir. */
export function parseProperties(text) {
  const properties = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/\\(.)/g, '$1');
    properties[key] = value;
  }
  return properties;
}

export function readLocalProperties(hostDirectory, requiredKeys = REQUIRED_PROPERTIES) {
  const path = join(hostDirectory, 'local.properties');
  if (!existsSync(path)) {
    throw new SetupError(
      `Missing ${path}. Copy local.properties.example next to it and fill in your own values.`,
    );
  }
  const properties = parseProperties(readFileSync(path, 'utf8'));
  const missing = requiredKeys.filter((key) => !properties[key]);
  if (missing.length > 0) {
    throw new SetupError(`local.properties lacks: ${missing.join(', ')}. See local.properties.example.`);
  }
  return properties;
}

function javaExecutable(jdkHome) {
  return join(jdkHome, 'bin', IS_WINDOWS ? 'java.exe' : 'java');
}

function jdkCandidates(environment) {
  const jdksFolder = join(homedir(), '.jdks');
  const installedJdks = existsSync(jdksFolder)
    ? readdirSync(jdksFolder).map((name) => join(jdksFolder, name))
    : [];
  return [
    environment.JAVA_HOME,
    'C:\\Program Files\\Android\\Android Studio\\jbr',
    '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
    join(homedir(), 'android-studio', 'jbr'),
    ...installedJdks,
  ].filter(Boolean);
}

/** Major version from the `release` file of a JDK, or null when it cannot be read. */
export function javaMajorVersion(jdkHome, readRelease = readReleaseFile) {
  const match = readRelease(jdkHome)?.match(/JAVA_VERSION="(?:1\.)?(\d+)/);
  return match ? Number(match[1]) : null;
}

function readReleaseFile(jdkHome) {
  const path = join(jdkHome, 'release');
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

/**
 * First usable JDK: JAVA_HOME, then Android Studio's bundled one, then ~/.jdks.
 * One whose version is known and older than 17 is skipped.
 */
export function findJdk(environment = process.env, exists = existsSync, readRelease = readReleaseFile) {
  const candidates = jdkCandidates(environment);
  const isUsable = (candidate) => {
    if (!exists(javaExecutable(candidate))) return false;
    const major = javaMajorVersion(candidate, readRelease);
    return major === null || major >= MINIMUM_JAVA_MAJOR_VERSION;
  };
  const found = candidates.find(isUsable);
  if (!found) {
    throw new SetupError(
      `No JDK ${MINIMUM_JAVA_MAJOR_VERSION} or newer found. Set JAVA_HOME or install Android Studio. Looked in:\n  ${candidates.join('\n  ')}`,
    );
  }
  return found;
}

/** The platform-tools folder of the Android SDK, from local.properties or the usual places. */
export function findAdb(localProperties, environment = process.env, exists = existsSync) {
  const sdkRoots = [
    localProperties['sdk.dir'],
    environment.ANDROID_HOME,
    environment.ANDROID_SDK_ROOT,
    environment.LOCALAPPDATA && join(environment.LOCALAPPDATA, 'Android', 'Sdk'),
    join(homedir(), 'Library', 'Android', 'sdk'),
    join(homedir(), 'Android', 'Sdk'),
  ].filter(Boolean);
  const executable = IS_WINDOWS ? 'adb.exe' : 'adb';
  const sdkRoot = sdkRoots.find((root) => exists(join(root, 'platform-tools', executable)));
  if (!sdkRoot) {
    throw new SetupError(`adb not found. Set sdk.dir in local.properties or ANDROID_HOME. Looked in:\n  ${sdkRoots.join('\n  ')}`);
  }
  return join(sdkRoot, 'platform-tools', executable);
}
