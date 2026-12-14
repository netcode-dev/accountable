# Spec: Running, sample data and testing

## 2.7 Running the app

- **N1** `npm run dev` starts everything on Mac, Linux and Windows. `npm install` is the one-time setup.
- **N2** The app needs no internet connection once installed. The API answers only requests addressed to `localhost` or `127.0.0.1`.
- **N3** Changes survive refresh and restart.
- **N4** `npm run seed` resets to the sample data.
- **N5** `npm test` runs all tests, using its own database, and fails if any test fails or unit test coverage is below 80%.
- **N6** `npm run check` also checks formatting (Prettier, ruff), lint (ESLint, ruff), a cyclomatic complexity of at most 15 per function, and secrets (gitleaks), before running `npm test`. `npm run check:quick` skips the end-to-end tests.
- **N7** In Claude Code, `npm run check:quick` runs when a turn ends if a non-Markdown file changed since the last pass, and a failure is sent back to the agent once. The `reviewer` subagent can only run Bash commands that read.

## 3.7 Sample data

Created when the database is new, and by `npm run seed`. All dates are relative to the day it runs.

- About 15 organizations across at least five industries.
- About 40 contacts at all three statuses.
- About 60 deals at every stage, with wins and losses in each of the past 12 months, open deals closing in the coming months and a few late ones.
- About 120 activities, including stage changes and follow-ups both overdue and due soon.

## 4. Testing

| Level | Covers |
| --- | --- |
| pytest | deal rules, move and reorder, delete effects, dashboard and funnel figures, validation |
| Vitest | money and date formats, board totals, late flag, table search and filter, forms |
| Playwright (`e2e/`, installed Chrome) | start on the dashboard, add, edit and delete each record, drag a card and refresh, log and complete a follow-up, switch to dark mode and reload, no console errors |

Playwright starts the app on its own ports with a freshly seeded test database.
