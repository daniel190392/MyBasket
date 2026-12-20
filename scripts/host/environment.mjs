import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const REQUIRED_PROPERTIES = ['auth.clientId', 'auth.endpoint', 'api.baseUrl'];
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

export function readLocalProperties(hostDirectory) {
  const path = join(hostDirectory, 'local.properties');
  if (!existsSync(path)) {
    throw new SetupError(
      `Missing ${path}. Copy local.properties.example next to it and fill in your own values.`,
    );
  }
  const properties = parseProperties(readFileSync(path, 'utf8'));
  const missing = REQUIRED_PROPERTIES.filter((key) => !properties[key]);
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

/** First valid JDK: JAVA_HOME, then Android Studio's bundled one, then ~/.jdks. */
export function findJdk(environment = process.env, exists = existsSync) {
  const candidates = jdkCandidates(environment);
  const found = candidates.find((candidate) => exists(javaExecutable(candidate)));
  if (!found) {
    throw new SetupError(
      `No JDK found. Set JAVA_HOME to a JDK 17 or install Android Studio. Looked in:\n  ${candidates.join('\n  ')}`,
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
