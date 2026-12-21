import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { stopMetro } from '../metro.mjs';

const UNUSED_PORT = 59_999;

test('stopMetro reports nothing to stop when there is no PID file', async () => {
  const stateDirectory = mkdtempSync(join(tmpdir(), 'host-metro-'));
  assert.equal(await stopMetro({ stateDirectory, port: UNUSED_PORT }), null);
});

test('stopMetro does not kill a PID when nothing listens on the port, and clears the file', async () => {
  const stateDirectory = mkdtempSync(join(tmpdir(), 'host-metro-'));
  const pidPath = join(stateDirectory, '.metro.pid');
  writeFileSync(pidPath, String(process.pid));

  const result = await stopMetro({ stateDirectory, port: UNUSED_PORT });

  assert.deepEqual(result, { pid: process.pid, alreadyStopped: true });
  assert.equal(existsSync(pidPath), false);
});
