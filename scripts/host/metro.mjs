import { spawn } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { run } from './run.mjs';

export const METRO_PORT = 8081;
const STARTUP_TIMEOUT_MS = 90_000;
const POLL_INTERVAL_MS = 500;
const IS_WINDOWS = process.platform === 'win32';
const LAUNCHER = fileURLToPath(new URL('./metro-launcher.mjs', import.meta.url));

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

/** Resolves true when the port listens, false on timeout or when the process exits first. */
async function waitUntilListening(port, hasExited) {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  while (Date.now() < deadline && !hasExited()) {
    if (await isPortInUse(port)) return true;
    await sleep(POLL_INTERVAL_MS);
  }
  return false;
}

/** Lets the emulator or device reach Metro on this machine. */
export function reverseMetroPort(adbPath) {
  run(adbPath, ['reverse', `tcp:${METRO_PORT}`, `tcp:${METRO_PORT}`], { capture: true });
}

function killProcessTree(pid) {
  if (IS_WINDOWS) {
    run('taskkill', ['/PID', String(pid), '/T', '/F'], { capture: true });
  } else {
    process.kill(-pid, 'SIGTERM');
  }
}

/** Starts Metro with a clean cache in the background and records its PID. */
export async function startMetro({ hostDirectory, stateDirectory }) {
  if (await isPortInUse(METRO_PORT)) {
    throw new Error(
      `Port ${METRO_PORT} is already in use. If it is a Metro started by this script, stop it with "npm run host:metro:stop".`,
    );
  }
  const cli = createRequire(join(hostDirectory, 'package.json')).resolve('react-native/cli.js');
  const logPath = join(stateDirectory, '.metro.log');
  const logDescriptor = openSync(logPath, 'w');
  const metroArguments = [cli, 'start', '--reset-cache', '--port', String(METRO_PORT)];
  const child = spawn(process.execPath, IS_WINDOWS ? [LAUNCHER, ...metroArguments] : metroArguments, {
    cwd: hostDirectory,
    detached: true,
    stdio: ['ignore', logDescriptor, logDescriptor],
    windowsHide: true,
  });
  child.unref();
  closeSync(logDescriptor);
  let exited = false;
  child.once('exit', () => {
    exited = true;
  });
  const pidPath = join(stateDirectory, '.metro.pid');
  writeFileSync(pidPath, String(child.pid));

  if (!(await waitUntilListening(METRO_PORT, () => exited))) {
    rmSync(pidPath, { force: true });
    if (!exited) killProcessTree(child.pid);
    throw new Error(`Metro did not start listening on ${METRO_PORT}. See ${logPath}.`);
  }
  return { pid: child.pid, logPath };
}

/**
 * Stops the Metro this script started, by its recorded PID. If nothing listens on the
 * port any more the PID may belong to an unrelated process, so it is not killed.
 * The PID file is removed only when it is safe: after the kill worked or the port is free.
 */
export async function stopMetro({ stateDirectory, port = METRO_PORT }) {
  const pidPath = join(stateDirectory, '.metro.pid');
  if (!existsSync(pidPath)) return null;
  const pid = Number(readFileSync(pidPath, 'utf8'));
  if (!(await isPortInUse(port))) {
    rmSync(pidPath);
    return { pid, alreadyStopped: true };
  }
  killProcessTree(pid);
  rmSync(pidPath);
  return { pid, alreadyStopped: false };
}
