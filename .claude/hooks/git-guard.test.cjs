'use strict';

// Run with: node --test <this file>

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { findViolation } = require('./git-guard.cjs');

const BLOCKED = [
  'git push -f',
  'git push -uf origin x',
  'git push origin x --force',
  'git push --force-with-lease=x origin x',
  'git push --forc origin x',
  'git push origin +x',
  'git push origin :x',
  'git push -d origin x',
  'git push origin --delete x',
  'git push --mirror',
  'git push --prune origin',
  'git push --no-verify',
  'git push https://example.com/r.git x',
  'git push git@example.com:r.git x',
  'git push --receive-pack=prog origin x',
  'git -C MyBasket push -f',
  'git -C "my folder" push "-f"',
  'git commit -n -m x',
  'git commit -nm x',
  'git commit -m x -n',
  'git commit -am x',
  'git commit --all -m x',
  'git commit --amend --no-edit',
  'git -C .. commit --no-verify -m x',
  'git -c core.hooksPath=/dev/null commit -m x',
  'git merge origin/main --no-verify',
  'git pull --ff-only --no-verify',
  'git fetch --upload-pack=prog origin',
  'git -C MyBasket pull --ff-only --upload-pack prog',
  'git add .',
  'git add -A',
  'git add --all',
  'git add -f .env',
  'git switch -f main',
  'git switch -C main',
  'git switch --discard-changes main',
  'cd MyBasket && git push -f',
  'git status; git push -f',
  'git status\ngit push -f',
  'echo x | git commit -n -F -',
  'ALLOW_MAIN_PUSH=1 git push -f origin main',
  '(git push -f)',
  'git push \\\n  --force',
  "cat <<'EOF' > notes.txt\ntext\nEOF\ngit push -f",
];

const ALLOWED = [
  'git push',
  'git push -u origin fix/012-follow-up',
  'git -C MyBasket push -u origin chore/x',
  'git push -o ci.skip-fast origin x',
  'git push -n origin x',
  'git push origin main',
  'git add .claude/settings.json .gitignore',
  'git -C .. add Tasks/001-add-feature.md',
  'git commit -m "Block git push -f and --no-verify"',
  'git commit -m "-n is not allowed"',
  'git commit -mfix-navigation',
  "git commit -m \"$(cat <<'EOF'\nDon't run git push -f\nEOF\n)\"",
  "cat <<'EOF' > notes.txt\ngit push -f\nEOF",
  'git switch main',
  'git switch -c feature/004-new-screen',
  'git -C MyBasket switch -c fix/005-a',
  'git pull --ff-only',
  'git fetch --prune',
  'git merge origin/main --no-edit',
  'git log -n 5',
  'git -C MyBasket log --all',
  'git branch -d chore/x',
  'gh pr create --title x --body "git push -f"',
  'echo git push -f',
];

test('blocks the commands that break the git rules', () => {
  for (const command of BLOCKED) {
    assert.ok(findViolation(command), `should block: ${command}`);
  }
});

test('allows the commands of the normal flow', () => {
  for (const command of ALLOWED) {
    assert.strictEqual(findViolation(command), null, `should allow: ${command}`);
  }
});

test('reads PowerShell quoting', () => {
  assert.ok(findViolation('& "C:\\Program Files\\Git\\cmd\\git.exe" push -f', 'PowerShell'));
  assert.ok(findViolation('git status; if ($?) { git push -f }', 'PowerShell'));
  assert.strictEqual(
    findViolation("git commit -m @'\nDon't run git push -f\n'@\ngit push", 'PowerShell'),
    null
  );
});

test('exits with code 2 only for a blocked command', () => {
  const run = (command) =>
    spawnSync(process.execPath, [path.join(__dirname, 'git-guard.cjs')], {
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
      encoding: 'utf8',
    });
  assert.strictEqual(run('git push -f').status, 2);
  assert.match(run('git push -f').stderr, /git-guard blocked/);
  assert.strictEqual(run('git push').status, 0);
});
