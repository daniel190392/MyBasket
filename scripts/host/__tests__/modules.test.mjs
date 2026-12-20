import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { findStaleModules, fingerprint, modulesInBuildOrder } from '../modules.mjs';

function createModule(directory, name, peers = {}) {
  mkdirSync(join(directory, 'src'), { recursive: true });
  mkdirSync(join(directory, 'lib'), { recursive: true });
  writeFileSync(
    join(directory, 'package.json'),
    JSON.stringify({ name, peerDependencies: peers }),
  );
  writeFileSync(join(directory, 'src', 'index.ts'), `export const name = '${name}';\n`);
  return { name, directory, manifest: { name, peerDependencies: peers } };
}

function createWorkspace() {
  const root = mkdtempSync(join(tmpdir(), 'host-modules-'));
  const ui = createModule(join(root, 'ui'), 'ui');
  const home = createModule(join(root, 'home'), 'home', { ui: '*' });
  const api = createModule(join(root, 'api'), 'api');
  const workspaceModules = new Map([ui, home, api].map((module) => [module.name, module]));
  return { root, ui, home, api, workspaceModules };
}

const hostManifest = { dependencies: { home: '^1.0.0', api: '^1.0.0', 'react-native': '0.82.1' } };

test('orders modules with their dependencies first and ignores non-workspace packages', () => {
  const { workspaceModules } = createWorkspace();
  const names = modulesInBuildOrder(hostManifest, workspaceModules).map((module) => module.name);
  assert.deepEqual(names, ['ui', 'home', 'api']);
});

test('fingerprint changes with a source file and ignores tests and line endings', () => {
  const { home } = createWorkspace();
  const original = fingerprint(home.directory);

  mkdirSync(join(home.directory, 'src', '__tests__'));
  writeFileSync(join(home.directory, 'src', '__tests__', 'a.test.ts'), 'test');
  writeFileSync(join(home.directory, 'src', 'index.ts'), "export const name = 'home';\r\n");
  assert.equal(fingerprint(home.directory), original);

  writeFileSync(join(home.directory, 'src', 'index.ts'), 'export const changed = 1;\n');
  assert.notEqual(fingerprint(home.directory), original);
});

test('a module is up to date when its stamp matches and nothing it uses changed', () => {
  const { workspaceModules } = createWorkspace();
  const ordered = modulesInBuildOrder(hostManifest, workspaceModules);
  const stale = findStaleModules(ordered, workspaceModules, () => 'same', () => 'same');
  assert.deepEqual(stale, []);
});

test('rebuilding a dependency also rebuilds the modules that consume it', () => {
  const { workspaceModules } = createWorkspace();
  const ordered = modulesInBuildOrder(hostManifest, workspaceModules);
  const stale = findStaleModules(
    ordered,
    workspaceModules,
    () => 'new',
    (directory) => (directory.endsWith('ui') ? 'old' : 'new'),
  );
  assert.deepEqual(
    stale.map((module) => module.name),
    ['ui', 'home'],
  );
});

test('a module without output is stale even if its stamp matches', () => {
  const { root, workspaceModules } = createWorkspace();
  const lonely = { name: 'lonely', directory: join(root, 'lonely'), manifest: { name: 'lonely' } };
  workspaceModules.set('lonely', lonely);
  const stale = findStaleModules([lonely], workspaceModules, () => 'same', () => 'same');
  assert.deepEqual(stale, [lonely]);
});
