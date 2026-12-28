import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const LAUNCHER = fileURLToPath(new URL('../metro-launcher.mjs', import.meta.url));

test('the launcher forwards the output and the exit code of the process it starts', () => {
  const script = 'process.stdout.write("out"); process.stderr.write("err"); process.exitCode = 3;';

  const result = spawnSync(process.execPath, [LAUNCHER, '-e', script], { encoding: 'utf8' });

  assert.equal(result.stdout, 'out');
  assert.equal(result.stderr, 'err');
  assert.equal(result.status, 3);
});
