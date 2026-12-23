# Git

Claude works through branches and pull requests without asking for permission:

- One branch per ticket, from an up to date `main`: `feature/NNN-short-title`, `fix/NNN-short-title`, or `chore/short-title` for work without a ticket.
- Split the progress into commits that can be understood on their own.
- Push when the task is finished, then open a pull request to `main`.
- A task that needs unmerged work branches from that task's branch and its pull request is stacked: `gh pr create --base <parent branch>`, with "Depends on #N, merge it first" in the description. GitHub retargets it to `main` when the parent is merged. Check the base after the merge.

## Only with the user's explicit authorization

- Merging into `main`, including merging a pull request.
- Pushing to `main`.

Authorization covers that one action. Never force-push, rewrite history or skip hooks (`--no-verify`).

The `PreToolUse` hook `.claude/hooks/git-guard.cjs` blocks many of the commands that break these rules, such as forced pushes, `--no-verify`, `--amend`, `git add .` or git outside the workspace. It catches mistakes, not commands hidden in scripts. Test it with `node --test .claude/hooks/git-guard.test.cjs`.

## Setup

Enable the versioned hooks once per clone: `git config core.hooksPath .githooks`. The `pre-push` hook stops Claude from pushing to `main`, and the `pre-commit` hook runs ESLint on the staged files (`npm run lint` runs it on everything).
