// Windows only. A detached process has no console, so every child Metro forks (its
// transform workers) would open a window of its own. This launcher is the detached
// process instead, and starts Metro with a hidden console that the workers inherit.
import { spawn } from 'node:child_process';

// stdio must be piped: with an inherited descriptor Node does not create the hidden console.
const child = spawn(process.execPath, process.argv.slice(2), {
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
});
child.stdout.pipe(process.stdout);
child.stderr.pipe(process.stderr);
child.once('close', (code) => {
  process.exitCode = code ?? 1;
});
