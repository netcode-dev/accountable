# Status

The MVP is built as `docs/changes/mvp/plan.md` sets out, phases 1 to 7 and the agent's part of phase 8. `npm test` passes. The dashboard and pipeline have been compared with mockup D in the browser and matched to it. What is left is the owner's human verification at the end of the plan.

## Dark mode

Built as `docs/changes/dark-mode/plan.md` sets out, phases 1 to 5. Screenshots of both modes are in `docs/changes/dark-mode/`. Reviewed with no Important findings, and the harness improved. What is left is the merge.

## Run the app

Needs Node.js 24 or later, [uv](https://docs.astral.sh/uv/), and, for the checks, Google Chrome and [gitleaks](https://github.com/gitleaks/gitleaks).

- `npm install`: one-time setup, and again after dependencies change
- `npm run dev`: start the app, then open http://localhost:5173
- `npm run seed`: reset to the sample data
- `npm run check`: formatting, lint, complexity, secret scan, then `npm test`
- `npm run check:quick`: the same without the end-to-end tests
- `npm run format`: fix formatting
- `npm test`: type checks, pytest and Vitest with 80% coverage, and Playwright
- `npm run types`: regenerate the frontend's API types after changing the API

Data is kept in `data/accountable.db`. Schema changes are new Alembic revisions: `uv run alembic revision --autogenerate -m "..."`.

## Notes

- With 500 deals the board is usable but dragging is less smooth.
- Mac and Linux are untested.
- Docs are organized for further changes: `docs/spec.md` summarizes the whole product and indexes the area files in `docs/specs/`, and each change has its own `docs/changes/<branch name>/` folder.
- Hooks: a lefthook pre-commit hook (`lefthook.yml`) formats staged files, then runs lint, types and gitleaks. Claude Code hooks (`.claude/hooks/`) run `npm run check:quick` when a turn ends if a non-Markdown file changed since the last pass, blocking once on failure, and block edits to `.env` files.
- CI: `.github/workflows/ci.yml` runs one `check` job on every push: gitleaks first, then `npm run check:quick`, which leaves out the end-to-end tests.
- Subagents (`.claude/agents/`), both on Haiku: `reviewer` reviews a branch against `docs/Review.md` without changing anything, with a hook (`.claude/hooks/readonly-bash.js`) that blocks Bash commands that write; `ui-check` checks the running app in the browser and saves screenshots to `.playwright-mcp/`.

## Review findings

From each change's review against `docs/Review.md`.

### MVP

| Level | Finding | Status |
| --- | --- | --- |
| Important | The API accepts any `Host` header, so a malicious website could read the data through DNS rebinding | Fixed |
| Nit | The contact and deal dialogs are blank if their dropdown lists fail to load | Fixed |
| Nit | Clearing a Won or Lost deal's close date saves without error, but the old date stays | Fixed |
| Nit | A huge record ID returns a 500, not a 404 | Fixed |
| Nit | Dropdowns are the browser's own, but the spec says Radix UI | Fixed |

### Dark mode

| Level | Finding | Status |
| --- | --- | --- |
| Nit | Chart tooltips have an outline and square corners, but the spec said rounded with no outline | Fixed in the spec |
| Nit | The Stop hook and `lefthook.yml` changes are outside this change's intent and plan | Kept |
| Nit | The Stop hook runs the checks again after a commit that changes no file contents | Fixed |
| Nit | A passing Stop hook crashes if it runs from a folder such as `backend/` | Open |
| Nit | The Stop hook skips Markdown changes, so a secret in one is first scanned at pre-commit | Open |
