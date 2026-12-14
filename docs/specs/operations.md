# Spec: Running, sample data and testing

## 2.7 Running the app

- **N1** `npm run dev` starts everything on Mac, Linux and Windows. `npm install` is the one-time setup, and signing in needs the Supabase settings in `.env`.
- **N2** The app needs an internet connection, for Supabase. The API answers only requests addressed to `localhost`, `127.0.0.1` or, on Render, the service's own onrender.com address.
- **N3** Changes survive refresh and restart.
- **N4** `npm run seed` resets a SQLite database to the sample data. On Supabase it adds the sample data only when there are no records, and never deletes anything.
- **N5** `npm test` runs all tests, using its own SQLite databases, and fails if any test fails or unit test coverage is below 80%. No test reads the database or Supabase settings in `.env` or touches Supabase, so the tests need no internet connection and CI needs no secrets. Every unit test runs in under a second on the development computer.
- **N6** `npm run check` also checks formatting (Prettier, ruff), lint (ESLint, ruff), a cyclomatic complexity of at most 15 per function, and secrets (gitleaks), before running `npm test`. `npm run check:quick` skips the end-to-end tests.
- **N7** In Claude Code, `npm run check:quick` runs when a turn ends if a non-Markdown file changed since the last pass, and a failure is sent back to the agent once. The `reviewer` subagent can only run Bash commands that read.
- **N8** `npm run dev:test` starts the app at `http://localhost:5273` (API on 8100, stand-in on 8101) with a seeded SQLite database and a local stand-in for Supabase Auth with a made-up test person, so it runs beside `npm run dev`. The end-to-end tests and `ui-check` sign in this way.
- **N9** The app deploys to Render's free plan as one web service, described by `render.yaml`, at its onrender.com address. Migrations run when it starts. The free plan sleeps when unused, so the first visit afterwards is slow. The built app also runs on a local computer the same way. `npm install` in CI or on Render adds no git hooks.

| Setting | Holds |
| --- | --- |
| `DATABASE_URL` | Supabase's session pooler connection string |
| `SUPABASE_URL` | the project's address |
| `SUPABASE_PUBLISHABLE_KEY` | the project's publishable key |
| `TIME_ZONE` | the team's time zone, such as `Europe/London`; `UTC` if not set |

Settings come from `.env` locally and are entered in Render when deployed. `render.yaml` names them without values. An empty value counts as not set. `.env` is read only when the app or `npm run seed` starts and by Vite, and `ACCOUNTABLE_ENV_FILE=none` turns that off.

`npm run build` builds the frontend, and `npm start` serves it with the API on `127.0.0.1:8000`. `API_HOST`, `API_PORT` or `PORT` change the address.

## 3.7 Sample data

Created when the database is new, and by `npm run seed` (N4). All dates are relative to the day it runs. Sample records have no person, so they show "Sample data".

- About 15 organizations across at least five industries.
- About 40 contacts at all three statuses.
- About 60 deals at every stage, with wins and losses in each of the past 12 months, open deals closing in the coming months and a few late ones.
- About 120 activities, including stage changes and follow-ups both overdue and due soon.

## 4. Testing

| Level | Covers |
| --- | --- |
| pytest | deal rules, move and reorder, delete effects, dashboard and funnel figures, validation, token check, who added and changed, search, seeding rules, time zone |
| Vitest | money and date formats, board totals, late flag, table search and filter, forms, sign-in screen, user menu, theme, search box |
| Playwright (`e2e/`, installed Chrome) | start on the dashboard, add, edit and delete each record, drag a card and refresh, log and complete a follow-up, sign in and out, search for each kind of record, switch theme and reload, no console errors |

Playwright starts the app on its own ports with a freshly seeded test database and the Supabase Auth stand-in (N8).
