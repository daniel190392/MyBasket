import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const STAMP_FILE = join('lib', '.build-stamp');

const IGNORED_SOURCE_DIRECTORIES = new Set(['__tests__', 'testing', 'node_modules']);
const FAMILIES_DIRECTORY = 'modules';

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function listDirectories(path) {
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/** Every `modules/<family>/<module>` that has a package.json, by package name. */
export function readWorkspaceModules(repositoryRoot) {
  const modulesRoot = join(repositoryRoot, FAMILIES_DIRECTORY);
  const found = new Map();
  for (const family of listDirectories(modulesRoot)) {
    for (const name of listDirectories(join(modulesRoot, family))) {
      const directory = join(modulesRoot, family, name);
      const manifestPath = join(directory, 'package.json');
      if (!existsSync(manifestPath)) continue;
      const manifest = readJson(manifestPath);
      found.set(manifest.name, { name: manifest.name, directory, manifest });
    }
  }
  return found;
}

function dependencyNames(manifest) {
  return Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies });
}

/** The workspace modules a package depends on, without going through the host. */
function workspaceDependencies(manifest, workspaceModules) {
  return dependencyNames(manifest).filter((name) => workspaceModules.has(name));
}

/**
 * The modules the host needs: the ones it lists plus what they depend on, with
 * dependencies first so each one is built after what it consumes.
 */
export function modulesInBuildOrder(hostManifest, workspaceModules) {
  const ordered = [];
  const visited = new Set();

  function visit(name) {
    if (visited.has(name)) return;
    visited.add(name);
    const module = workspaceModules.get(name);
    for (const dependency of workspaceDependencies(module.manifest, workspaceModules)) {
      visit(dependency);
    }
    ordered.push(module);
  }

  workspaceDependencies(hostManifest, workspaceModules).forEach(visit);
  return ordered;
}

function sourceFiles(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return IGNORED_SOURCE_DIRECTORIES.has(entry.name) ? [] : sourceFiles(path);
    }
    return [path];
  });
}

function buildConfigFiles(moduleDirectory) {
  return readdirSync(moduleDirectory)
    .filter((file) => file === 'package.json' || /^tsconfig.*\.json$/.test(file))
    .map((file) => join(moduleDirectory, file));
}

/** Hash of what `npm run build` reads: the sources, package.json and tsconfig files. */
export function fingerprint(moduleDirectory) {
  const files = [...sourceFiles(join(moduleDirectory, 'src')), ...buildConfigFiles(moduleDirectory)]
    .filter((file) => statSync(file).isFile())
    .sort();
  const hash = createHash('sha256');
  for (const file of files) {
    hash.update(relative(moduleDirectory, file).replaceAll('\\', '/'));
    hash.update(readFileSync(file).toString('utf8').replaceAll('\r\n', '\n'));
  }
  return hash.digest('hex');
}

export function readStamp(moduleDirectory) {
  const path = join(moduleDirectory, STAMP_FILE);
  return existsSync(path) ? readFileSync(path, 'utf8').trim() : null;
}

/**
 * Decides which modules to rebuild. A module is stale when its output is missing,
 * its stamp differs from its fingerprint, or something it depends on is rebuilt.
 * `modules` must be in build order; `currentFingerprint` and `currentStamp` are injectable.
 */
export function findStaleModules(modules, workspaceModules, currentFingerprint, currentStamp) {
  const stale = new Set();
  for (const module of modules) {
    const outputMissing = !existsSync(join(module.directory, 'lib'));
    const changed = currentStamp(module.directory) !== currentFingerprint(module.directory);
    const dependencyStale = workspaceDependencies(module.manifest, workspaceModules).some((name) =>
      stale.has(name),
    );
    if (outputMissing || changed || dependencyStale) stale.add(module.name);
  }
  return modules.filter((module) => stale.has(module.name));
}
