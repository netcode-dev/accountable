# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today
- `docs/TECH_STACK.md`: the stack
- `docs/Standards.md`: the coding standards every change follows
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: one folder per change, holding its `intent.md` and `plan.md`

Read only the folder for the current branch's change. The other folders are history; `spec.md` already includes what they built.

Update `docs/STATUS.md` when you finish a piece of work

Before finishing a build, compare it with every line of `docs/spec.md` that it touches, including the library and look and feel tables. Where the two differ, fix the code, or update the spec and say so

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`

## Testing

Run `npm run check` before calling a piece of work finished. It runs formatting, lint and complexity checks, a gitleaks secret scan and type checks (tsc and ty), then `npm test`: pytest and Vitest with at least 80% coverage, and the Playwright end-to-end tests (needs Chrome). It stops at the first step that fails and exits non-zero.

- `npm run check:quick`: the same checks without the end-to-end tests
- `npm run format`: fix formatting with Prettier and ruff
