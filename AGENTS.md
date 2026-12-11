# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` before calling a piece of work finished. It runs every check: types, pytest, Vitest and the Playwright end-to-end tests (needs Chrome). It stops at the first step that fails and exits non-zero.
