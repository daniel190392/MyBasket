import { spawnSync } from 'node:child_process';

const IS_WINDOWS = process.platform === 'win32';

function quoteForShell(argument) {
  return IS_WINDOWS && /\s/.test(argument) ? `"${argument}"` : argument;
}

/**
 * Runs a command to the end. On Windows `.cmd` and `.bat` files need a shell, so the
 * command line is built with quoted arguments. Throws if the command fails.
 */
export function run(command, args, { cwd, env, capture = false } = {}) {
  const options = {
    cwd,
    env: { ...process.env, ...env },
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    encoding: 'utf8',
  };
  const result = IS_WINDOWS
    ? spawnSync([command, ...args].map(quoteForShell).join(' '), { ...options, shell: true })
    : spawnSync(command, args, options);
  if (result.status !== 0) {
    throw new Error(`Command failed (${result.status}): ${command} ${args.join(' ')}`);
  }
  return result.stdout ?? '';
}
