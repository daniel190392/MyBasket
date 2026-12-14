# Clean code (all platforms)

Write code as a senior engineer would: simple, readable, and easy to change.

## Language

- All code is written in **English**: identifiers, comments, commit messages, documentation inside the code, and user-facing string keys.

## Principles

- Names reveal intent. Avoid abbreviations, single letters (except trivial loop indices) and generic names like `data`, `info`, `manager`, `helper`.
- Functions do one thing, stay small, and have few parameters. Prefer early returns over deep nesting.
- Single responsibility per file, class and component. Split when a file mixes concerns.
- No duplicated logic: extract it when the third repetition appears, not before.
- No dead code, commented-out code, unused imports or leftover debug logs (`console.log`, `println`, `print`).
- No magic numbers or strings: use named constants or theme tokens.
- Comments explain **why**, not what. If a comment explains what, rename or extract instead.
- Handle errors explicitly. Never swallow exceptions silently.
- Prefer immutability and pure functions. Avoid shared mutable state.
- Do not add abstractions, parameters or features "just in case". Solve the current requirement.
- Keep the change focused: do not refactor unrelated code in the same change.

## File size

A safety net, not a design goal: length is a symptom, mixed concerns are the problem.

- A source file has at most **300 lines**, not counting blank lines and comments. Imports and styles count.
- Above **200 lines**, check whether the file mixes concerns. Keeping it as it is can be the right answer.
- Exempt: tests (`__tests__/`), test support (`testing/`), `strings.ts`, data and theme tokens (`theme/`, `iconShapes.ts`) and generated code.
- New files follow the limit.
- A small change to a file that is already over it does not require a refactor. A new responsibility goes in its own file, so the long one does not grow.
- Splitting an existing file is its own task, not part of an unrelated change.
- Never split a file only to meet the number: no filler `helpers.ts` or `styles.ts`.
