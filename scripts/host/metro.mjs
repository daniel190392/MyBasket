import { spawn } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import { join } from 'node:path';

import { run } from './run.mjs';

export const METRO_PORT = 8081;
const STARTUP_TIMEOUT_MS = 90_000;
const POLL_INTERVAL_MS = 500;
const IS_WINDOWS = process.platform === 'win32';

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

async function waitUntilListening(port) {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  while (Date.now() < deadline) {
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
  const child = spawn(process.execPath, [cli, 'start', '--reset-cache', '--port', String(METRO_PORT)], {
    cwd: hostDirectory,
    detached: true,
    stdio: ['ignore', logDescriptor, logDescriptor],
    windowsHide: true,
  });
  child.unref();
  closeSync(logDescriptor);
  writeFileSync(join(stateDirectory, '.metro.pid'), String(child.pid));

  if (!(await waitUntilListening(METRO_PORT))) {
    killProcessTree(child.pid);
    throw new Error(`Metro did not listen on ${METRO_PORT} in time. See ${logPath}.`);
  }
  return { pid: child.pid, logPath };
}

/** Stops the Metro this script started, by its recorded PID. */
export function stopMetro({ stateDirectory }) {
  const pidPath = join(stateDirectory, '.metro.pid');
  if (!existsSync(pidPath)) return null;
  const pid = Number(readFileSync(pidPath, 'utf8'));
  rmSync(pidPath);
  try {
    killProcessTree(pid);
  } catch {
    return { pid, alreadyStopped: true };
  }
  return { pid, alreadyStopped: false };
}
