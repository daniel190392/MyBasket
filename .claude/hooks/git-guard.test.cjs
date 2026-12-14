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
  "# don't forget\ngit push -f",
  'if git push -f; then echo x; fi',
  '! git push -f',
  'nohup git push -f',
  'timeout 60 git push -f',
  'git push --repo=https://example.com/r.git x',
  'git push --repo git@example.com:r.git x',
  'git push example.com:org/r.git x',
  'git push -o x example.com:org/r.git',
  'git add -u',
  'git add --update',
  'git commit . -m x',
  'git config --unset core.hooksPath',
  'git -C MyBasket config core.hooksPath /dev/null',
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
  "git commit -m \"$(cat <<'EOF'\nBlock the \"commit -n\" shortcut\n\"git commit --amend\"\nEOF\n)\"",
  "gh pr create --body \"$(cat <<'EOF'\nThe \"git push -f\" form\nEOF\n)\"",
  'git push origin x # never --force',
  'git push origin HEAD:feature/006-x',
  'git config core.hooksPath .githooks',
];

const POWERSHELL_BLOCKED = [
  'if ($?) {git push -f}',
  '{ git add .}',
  '$out = git push -f',
  '$out=git push -f',
  'git add .\\',
];

const POWERSHELL_ALLOWED = [
  'git switch main; if ($?) { git pull --ff-only }',
  'git log @{u}..HEAD',
  'git diff HEAD@{1}',
  'git -C ${repo} push',
  '<# git push -f #> git push',
  'git push # --force',
  'git commit -m "Block git push -f"',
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

test('reads PowerShell syntax', () => {
  for (const command of POWERSHELL_BLOCKED) {
    assert.ok(findViolation(command, 'PowerShell'), `should block: ${command}`);
  }
  for (const command of POWERSHELL_ALLOWED) {
    assert.strictEqual(findViolation(command, 'PowerShell'), null, `should allow: ${command}`);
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

test('blocks git outside the project', () => {
  const projectDir = path.resolve('/work/Proyecto');
  const check = (command, cwd = projectDir, shell = 'Bash') =>
    findViolation(command, shell, { cwd, projectDir });

  for (const command of [
    'git -C .. status',
    'git -C ../other push',
    'git -C MyBasket -C ../.. status',
    'git --git-dir=../other/.git log',
    'git --work-tree ../other status',
    'git -C ~ status',
    'cd .. && git status',
    'cd MyBasket; cd ../..; git push',
    'pushd ../other && git push',
    'cd && git status',
    'git status && cd .. && git status',
    '(cd MyBasket && git status); git -C .. status',
    '(cd .. && git status)',
    'if cd ..; then git status; fi',
  ]) {
    assert.ok(check(command), `should block: ${command}`);
  }
  assert.ok(check('git status', path.resolve('/work')));
  assert.ok(check('Set-Location ..; git status', projectDir, 'PowerShell'));

  for (const command of [
    'git status',
    'git -C MyBasket status',
    'git -C MyBasket -C .. status',
    'cd MyBasket && git -C .. status',
    'pushd .. && popd && git status',
    'cd .. && ls',
    '(cd .. && ls); git status',
    'x=$(cd .. && pwd); git status',
    'cd "$SOMEWHERE" && git status',
  ]) {
    assert.strictEqual(check(command), null, `should allow: ${command}`);
  }
});

test('lets a nested repository reach the workspace, not beyond', () => {
  const projectDir = path.resolve('/work/Proyecto/MyBasket');
  const at = { cwd: projectDir, projectDir };
  assert.strictEqual(findViolation('git -C .. status', 'Bash', at), null);
  assert.ok(findViolation('git -C ../.. status', 'Bash', at));
});

test('exits with code 2 only for a blocked command', () => {
  const run = (command) =>
    spawnSync(process.execPath, [path.join(__dirname, 'git-guard.cjs')], {
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: '' },
    });
  assert.strictEqual(run('git push -f').status, 2);
  assert.match(run('git push -f').stderr, /git-guard blocked/);
  assert.strictEqual(run('git push').status, 0);
});
