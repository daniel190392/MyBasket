#!/usr/bin/env node
'use strict';

// PreToolUse hook for Bash and PowerShell: blocks git commands that break the
// git rules (force, delete remote refs, skip hooks, amend a commit, stage
// without naming files, run another program, or work outside the project).
// Rebase and reset are not covered:
// no permission rule allows them without asking. Permission rules only compare
// text, so this reads the options of each command instead.
// It is a guard against mistakes, not a sandbox: git hidden inside a script,
// an alias or a variable is not seen.
// Each repository keeps its own copy of this file: change the three together.

const fs = require('fs');
const os = require('os');
const path = require('path');

// Repositories nested in the workspace: from them, the parent is also inside.
const NESTED_REPOS = ['MyBasket', 'MyBasketBackend'];

const CHANGE_DIR = ['cd', 'chdir', 'pushd', 'set-location', 'push-location', 'sl'];
const RESTORE_DIR = ['popd', 'pop-location'];

// Marks where a Bash subshell starts and ends: a "cd" inside it stays inside.
const SUBSHELL = { '(': '\0(', ')': '\0)' };

// short: letters blocked even when bundled (-uf). valueShort: letters that take
// a value, so the rest of the bundle is not an option.
// long: [name, shortest abbreviation that git accepts for it].
const RULES = {
  push: {
    short: { f: 'force push', d: 'deletes a remote branch' },
    valueShort: 'o',
    valueOptions: ['-o', '--push-option'],
    long: [
      ['--force', '--forc'],
      ['--force-with-lease', '--force-w'],
      ['--force-if-includes', '--force-i'],
      ['--mirror', '--mi'],
      ['--delete', '--de'],
      ['--prune', '--pru'],
      ['--no-verify', '--no-veri'],
      ['--receive-pack', '--rece'],
      ['--exec', '--ex'],
    ],
  },
  commit: {
    short: { n: 'skips hooks', a: 'stages files without naming them' },
    valueShort: 'mFCctuS',
    valueOptions: ['-m', '-F', '-C', '-c', '-t', '--message', '--file'],
    long: [
      ['--no-verify', '--no-veri'],
      ['--amend', '--am'],
      ['--all', '--all'],
    ],
  },
  merge: {
    valueShort: 'mF',
    valueOptions: ['-m', '-F', '--message', '--file'],
    long: [['--no-verify', '--no-veri']],
  },
  pull: {
    long: [
      ['--no-verify', '--no-veri'],
      ['--upload-pack', '--upl'],
    ],
  },
  fetch: { long: [['--upload-pack', '--upl']] },
  add: {
    short: {
      A: 'stages every file',
      u: 'stages every modified file',
      f: 'stages ignored files',
    },
    long: [
      ['--all', '--al'],
      ['--update', '--up'],
      ['--force', '--forc'],
      ['--no-ignore-removal', '--no-ignore-r'],
    ],
  },
  switch: {
    short: { f: 'discards local changes', C: 'resets an existing branch' },
    valueShort: 'c',
    long: [
      ['--force', '--forc'],
      ['--force-create', '--force-c'],
      ['--discard-changes', '--disc'],
    ],
  },
};

// Global git options whose value is the next token.
const GLOBAL_VALUE_OPTIONS = ['-C', '-c', '--git-dir', '--work-tree', '--namespace'];

// Words that can precede the program name in a command.
const PREFIXES = [
  '&', 'command', 'env', 'exec', 'sudo', 'time', 'nohup', '!', '{', '(',
  'if', 'elif', 'then', 'else', 'while', 'until', 'do',
];

const EVERYTHING = ['.', './', '.\\', '*', ':/'];

// Splits a command line into commands, each one a list of unquoted tokens.
function parseCommands(line, shell) {
  const escape = shell === 'PowerShell' ? '`' : '\\';
  const commands = [];
  const heredocs = [];
  let tokens = [];
  let token = null;
  let quote = null;

  const append = (text) => {
    token = (token === null ? '' : token) + text;
  };
  const endToken = () => {
    if (token !== null) tokens.push(token);
    token = null;
  };
  const endCommand = () => {
    endToken();
    if (tokens.length) commands.push(tokens);
    tokens = [];
  };

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (quote) {
      // "$(cat <<'EOF' ... EOF)": quotes inside the heredoc body do not count.
      const inner =
        shell === 'Bash' && quote === '"' && token.includes('$(') &&
        /^<<-?\s*(['"]?)([A-Za-z_]\w*)\1[^\n]*\n/.exec(line.slice(i));
      if (inner) {
        const closing = new RegExp(`^\\s*${inner[2]}\\s*$`, 'm');
        const match = closing.exec(line.slice(i + inner[0].length));
        const end = match ? i + inner[0].length + match.index + match[0].length : line.length;
        append(line.slice(i, end));
        i = end - 1;
      } else if (char === quote) quote = null;
      else if (char === escape && quote === '"' && next !== undefined) {
        append(next);
        i += 1;
      } else append(char);
      continue;
    }

    // Comments: PowerShell blocks, then "#" at the start of a word.
    if (shell === 'PowerShell' && char === '<' && next === '#') {
      const end = line.indexOf('#>', i + 2);
      i = end === -1 ? line.length : end + 1;
      continue;
    }
    if (char === '#' && token === null) {
      const end = line.indexOf('\n', i);
      i = end === -1 ? line.length : end - 1;
      continue;
    }

    // PowerShell braces open script blocks, except in @{...} and ${...}.
    if (shell === 'PowerShell' && (char === '{' || char === '}')) {
      const end = line.indexOf('}', i);
      if (char === '{' && /[@$]$/.test(token || '') && end !== -1) {
        append(line.slice(i, end + 1));
        i = end;
      } else endCommand();
      continue;
    }

    // PowerShell here-string: everything up to the closing mark is one token.
    if (shell === 'PowerShell' && char === '@' && (next === "'" || next === '"')) {
      const end = line.indexOf(`\n${next}@`, i + 2);
      const stop = end === -1 ? line.length : end;
      append(line.slice(i + 2, stop));
      i = stop + 2;
      continue;
    }

    // Bash heredoc: remember the delimiter and skip its body at the line end.
    const heredoc = shell === 'Bash' && /^<<-?\s*(['"]?)([A-Za-z_]\w*)\1/.exec(line.slice(i));
    if (heredoc && line[i - 1] !== '<') {
      heredocs.push(heredoc[2]);
      i += heredoc[0].length - 1;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      append('');
    } else if (char === escape && next !== undefined) {
      // An escaped line break joins two lines.
      if (next !== '\n' && next !== '\r') append(next);
      i += next === '\r' ? 2 : 1;
    } else if (char === '\n') {
      endCommand();
      while (heredocs.length) {
        const delimiter = heredocs.shift();
        const closing = new RegExp(`^\\s*${delimiter}\\s*$`, 'm');
        const match = closing.exec(line.slice(i + 1));
        i = match ? i + 1 + match.index + match[0].length - 1 : line.length;
      }
    } else if (';|()'.includes(char) || (char === '&' && (next === '&' || tokens.length || token))) {
      endCommand();
      if (shell === 'Bash' && SUBSHELL[char]) commands.push([SUBSHELL[char]]);
    } else if (/\s/.test(char)) {
      endToken();
    } else {
      append(char);
    }
  }
  endCommand();
  return commands;
}

// Returns { subcommand, args, globals } when the command runs git, or null.
function parseGit(tokens) {
  let i = 0;
  for (; i < tokens.length; i += 1) {
    if (PREFIXES.includes(tokens[i]) || /^\w+=/.test(tokens[i])) continue;
    if (tokens[i] === 'timeout') {
      while ((tokens[i + 1] || '').startsWith('-')) i += 1;
      i += 1; // the duration
    } else if (/^\$[\w:]+$/.test(tokens[i]) && tokens[i + 1] === '=') {
      i += 1; // PowerShell: $out = git ...
    } else break;
  }
  const program = (tokens[i] || '').replace(/^\$[\w:]+=/, '');
  if (!/(^|[\\/])git(\.exe)?$/i.test(program)) return null;

  const globals = [];
  for (i += 1; i < tokens.length && tokens[i].startsWith('-'); i += 1) {
    globals.push(tokens[i]);
    if (GLOBAL_VALUE_OPTIONS.includes(tokens[i])) {
      i += 1;
      globals.push(tokens[i] || '');
    }
  }
  return { subcommand: tokens[i], args: tokens.slice(i + 1), globals };
}

// A URL or the scp form host:path, as opposed to the name of a remote.
const isAddress = (value) => value.includes('://') || /^[^/]+@[^/]+:/.test(value);

function checkRefOrPath(subcommand, arg, isRemote) {
  if (subcommand === 'push') {
    if (arg.startsWith('+')) return 'force push';
    if (arg.startsWith(':')) return 'deletes a remote branch';
    if (isAddress(arg) || (isRemote && arg.includes(':'))) return 'pushes to another address';
  }
  if ((subcommand === 'add' || subcommand === 'commit') && EVERYTHING.includes(arg)) {
    return 'stages files without naming them';
  }
  return null;
}

function checkArgs(subcommand, args) {
  const rule = RULES[subcommand];
  if (!rule) return null;
  let optionsEnded = false;
  let positionals = 0;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--' && !optionsEnded) {
      optionsEnded = true;
    } else if (!optionsEnded && arg.startsWith('--')) {
      const name = arg.split('=')[0];
      if (subcommand === 'push' && name.startsWith('--rep') && '--repo'.startsWith(name)) {
        const value = arg.includes('=') ? arg.slice(name.length + 1) : args[(i += 1)] || '';
        if (isAddress(value) || value.includes(':')) return `${arg} pushes to another address`;
        continue;
      }
      const found = rule.long.find(([full, min]) => full.startsWith(name) && name.startsWith(min));
      if (found) return `${found[0]} is not allowed`;
      if ((rule.valueOptions || []).includes(arg)) i += 1;
    } else if (!optionsEnded && arg.startsWith('-')) {
      const letters = arg.slice(1);
      for (let j = 0; j < letters.length; j += 1) {
        const reason = (rule.short || {})[letters[j]];
        if (reason) return `-${letters[j]} ${reason}`;
        if ((rule.valueShort || '').includes(letters[j])) {
          if (j === letters.length - 1 && (rule.valueOptions || []).includes(`-${letters[j]}`)) i += 1;
          break;
        }
      }
    } else {
      const reason = checkRefOrPath(subcommand, arg, positionals === 0);
      positionals += 1;
      if (reason) return `${arg} ${reason}`;
    }
  }
  return null;
}

// Setting core.hooksPath is part of the setup; removing or emptying it is not.
function disablesHooks(args) {
  const key = args.findIndex((arg) => /^core\.hookspath$/i.test(arg));
  if (key === -1) return false;
  return (
    args.some((arg) => arg === 'unset' || arg.startsWith('--unset')) ||
    ['', '/dev/null'].includes(args[key + 1])
  );
}

// Resolves a path as written in a command. Returns null when it cannot be
// known without running the shell (variables, "cd -").
function resolvePath(from, target) {
  if (target === '-' || /[$%`]/.test(target)) return null;
  let value = target.replace(/^~(?=$|[\\/])/, () => os.homedir());
  // Git Bash writes C:\ as /c/.
  if (process.platform === 'win32') value = value.replace(/^\/([a-z])(?=$|\/)/i, '$1:/');
  return path.resolve(from, value);
}

function isInside(root, dir) {
  const relative = path.relative(root, dir);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function workspaceRoot(projectDir) {
  return NESTED_REPOS.includes(path.basename(projectDir)) ? path.dirname(projectDir) : projectDir;
}

// The directories a git command works on, following -C, --git-dir and --work-tree.
function gitDirectories(cwd, globals) {
  let dir = cwd;
  const others = [];
  for (let i = 0; i < globals.length; i += 1) {
    const [name, inline] = globals[i].split(/=(.*)/s);
    if (name === '-C') dir = resolvePath(dir, globals[(i += 1)]) || dir;
    else if (name === '--git-dir' || name === '--work-tree') {
      const value = inline !== undefined ? inline : globals[(i += 1)];
      others.push(resolvePath(dir, value) || dir);
    }
  }
  return [dir, ...others];
}

// Returns why the command line is blocked, or null when it is allowed.
// The location is only checked when both cwd and projectDir are given.
function findViolation(line, shell = 'Bash', { cwd, projectDir } = {}) {
  const root = cwd && projectDir ? workspaceRoot(path.resolve(projectDir)) : null;
  const stack = [];
  const subshells = [];
  let dir = cwd;

  for (const tokens of parseCommands(line, shell)) {
    if (tokens[0] === SUBSHELL['(']) subshells.push(dir);
    // A ")" with nothing open belongs to a "case" pattern.
    if (tokens[0] === SUBSHELL[')'] && subshells.length) dir = subshells.pop();

    // Skip what can precede the command, such as the second "&" of "&&".
    const start = tokens.findIndex((token) => !PREFIXES.includes(token));
    const words = start === -1 ? [] : tokens.slice(start);
    const program = (words[0] || '').toLowerCase();
    if (root && CHANGE_DIR.includes(program)) {
      const target = words.slice(1).find((token) => token === '-' || !token.startsWith('-'));
      if (program.startsWith('push')) stack.push(dir);
      dir = resolvePath(dir, target === undefined ? '~' : target) || dir;
      continue;
    }
    if (root && RESTORE_DIR.includes(program)) {
      dir = stack.pop() || dir;
      continue;
    }

    const git = parseGit(tokens);
    if (!git) continue;
    if (root) {
      const outside = gitDirectories(dir, git.globals).find((used) => !isInside(root, used));
      if (outside) return `git works outside the project: ${outside}`;
    }
    if (git.globals.some((option) => /^core\.hookspath=/i.test(option))) {
      return 'core.hooksPath skips hooks';
    }
    if (git.subcommand === 'config' && disablesHooks(git.args)) {
      return 'git config: turns off the versioned hooks';
    }
    const reason = checkArgs(git.subcommand, git.args);
    if (reason) return `git ${git.subcommand}: ${reason}`;
  }
  return null;
}

function main() {
  const { tool_name: shell, tool_input: input, cwd } = JSON.parse(fs.readFileSync(0, 'utf8'));
  const violation = findViolation((input && input.command) || '', shell, {
    cwd,
    projectDir: process.env.CLAUDE_PROJECT_DIR,
  });
  if (!violation) return;
  // Exit code 2 blocks the tool call and shows the message to Claude.
  console.error(`git-guard blocked this command. ${violation}. See the git rules of the project.`);
  process.exitCode = 2;
}

if (require.main === module) main();

module.exports = { findViolation };
