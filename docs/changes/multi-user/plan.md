# Plan: sign-in, search and a user menu

Builds `docs/changes/multi-user/intent.md` as `docs/spec.md` and `docs/specs/` describe it.

## Files that change

Each file belongs to one part, so each part can go to its own agent.

### Agreed between parts

| Item | Agreement |
| --- | --- |
| Settings | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `TIME_ZONE`, read through `app/config.py`. An empty value counts as not set |
| `.env` | Loaded only by the entry points (`python -m app`, `python -m app.seed`, `vite`), never on import. `ACCOUNTABLE_ENV_FILE=none` turns it off, and every test run sets that |
| Time | `app.clock.now()` and `app.clock.today()` give the team's local time. No other code calls `datetime.now()` or `date.today()` |
| Columns | `users(id, name, email, created_at)`; `created_by` and `updated_by` on the four record tables, nullable, pointing at `users.id` |
| Responses | Records and activities have `added_by: str \| null`. Null shows as "Sample data" |
| `GET /api/me` | `{id, name, email, time_zone}` |
| `GET /api/search?q=` | `{organizations, contacts, deals}`, each a list of up to five `{id, name}` |
| Auth stand-in | `http://127.0.0.1:8766` for Playwright, `8101` for `dev:test`. Person "Test Person", `test@example.com`; the password is a constant in the stand-in |
| `dev:test` ports | web 5273, API 8100, so it runs beside `npm run dev` |

### Part 1: Setup and dependencies

| File | Change |
| --- | --- |
| `pyproject.toml`, `uv.lock` | Add `psycopg[binary]`, `pyjwt[crypto]`, `python-dotenv`, `tzdata` |
| `frontend/package.json`, `package-lock.json` | Add `@supabase/supabase-js` |
| `package.json` | Scripts `build`, `start`, `dev:test` |
| `.env.example` (new) | The four settings with no values. The env hook allows this file |
| `.gitleaks.toml` (new) | Default rules, skipping `.env` and `frontend/dist` |

The case for each new dependency:

| Dependency | Why |
| --- | --- |
| `psycopg` | SQLAlchemy needs a driver for Postgres |
| `pyjwt[crypto]` | Checks ES256 tokens against the project's public keys. Hand-written token checks are unsafe |
| `@supabase/supabase-js` | Sign-in, session storage and token renewal |
| `python-dotenv` | Reads `.env`. Already installed with `uvicorn[standard]`, now declared |
| `tzdata` | Windows has no time zone database of its own |

### Part 2: Database

| File | Change |
| --- | --- |
| `backend/app/config.py` (new) | Settings and `.env` loading |
| `backend/app/clock.py` (new) | Team time |
| `backend/app/db.py` | `users`; `created_by`, `updated_by`; engine from a URL (`postgresql+psycopg`, `pool_pre_ping`) or a SQLite path; `value_cents` becomes `BigInteger`; `is_id` limited to the Postgres integer range |
| `backend/migrations/env.py` | Uses the same URL, and can write Postgres SQL without a connection |
| `backend/migrations/versions/0002_add_people.py` (new) | The table and columns above, `BigInteger`, and on Postgres row level security on every table, `alembic_version` included |
| `backend/app/seed.py` | Inserts without fixed ids and links rows by the ids returned; on Postgres fills only when the four record tables are empty and never resets |
| `backend/tests/conftest.py` | Clears the four settings, sets `ACCOUNTABLE_ENV_FILE=none`, copies a database migrated once per run, loads `signed_in.py` |
| `backend/tests/test_migrations.py`, `test_seed.py`, `test_config.py` (new) | See Proof |

The row level security statement is the one piece of raw SQL, as SQLAlchemy has no construct for it.

### Part 3: API

| File | Change |
| --- | --- |
| `backend/app/auth.py` (new) | Checks signature, issuer, audience, expiry and that the person is not anonymous; the key source is passed in; 401 for a bad token, 503 if the keys can't be fetched |
| `backend/app/services/people.py` (new) | Adds or updates the person's row from the token; name from `user_metadata.name`, else email |
| `backend/app/services/search.py` (new) | Compares `casefold()` of normalized names in Python, so SQLite and Postgres match the same and `%`, `_` are plain text |
| `backend/app/routes/search.py`, `me.py` (new) | The two new routes |
| `backend/app/main.py` | Token required on every `/api` route but health; `/docs` and `/openapi.json` off; allows the Render host name; serves `frontend/dist` with a fallback to `index.html` outside `/api`; chooses when to seed by whether the tables exist |
| `backend/app/__main__.py` | Loads `.env`; host and port from the environment |
| `backend/app/routes/common.py` | The current person as a dependency |
| `backend/app/routes/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py` | Set who added and changed; team time |
| `backend/app/queries.py`, `schemas.py` | `added_by`; `occurred_at` defaults to team time |
| `backend/app/services/deal_rules.py` | Who changed the moved card and added the stage entry; on Postgres a transaction lock before positions are read; renumbering as one batched update |
| `backend/app/services/deletes.py` | Who changed the unlinked records |
| `frontend/src/api/schema.d.ts` | Regenerated with `npm run types` |
| `backend/tests/signed_in.py` (new) | A test signing key, tokens and signed-in clients |
| `backend/tests/test_auth.py`, `test_attribution.py`, `test_search.py`, `test_time.py`, `test_static.py` (new); `test_records.py`, `test_deletes.py`, `test_ordering.py`, `test_deal_rules.py`, `test_dashboard.py` | See Proof |

### Part 4: Frontend

| File | Change |
| --- | --- |
| `frontend/vite.config.ts`, `src/env.d.ts` (new) | Reads the root `.env` and defines only the Supabase URL and publishable key in the build |
| `src/lib/auth.ts` (new) | A small sign-in interface over supabase-js, so tests pass a fake |
| `src/components/SessionProvider.tsx`, `src/pages/SignIn.tsx` (new) | Session, sign-in screen, team time zone, clearing data on sign-out |
| `src/main.tsx`, `src/App.tsx` | Signed out shows the sign-in screen at the same address |
| `src/api/client.ts`, `hooks.ts`, `types.ts` | Sends the token; 401 returns to sign-in; `me` and search queries |
| `src/lib/format.ts` | Today, now and the long day in the team's time zone |
| `src/components/AddedBy.tsx` (new), `Details.tsx`, `Timeline.tsx`; `src/pages/Organization.tsx`, `Contact.tsx`, `Deal.tsx`, `Dashboard.tsx` | Who added each record and activity |
| `src/components/TopBar.tsx`, `Search.tsx` (new), `Layout.tsx` | Top bar and search box (ARIA combobox, short typing delay; no new library) |
| `src/components/UserMenu.tsx`, `src/lib/initials.ts` (new) | Radix dropdown with theme choice and "Sign out" (this browser only) |
| `src/lib/theme.ts`, `index.html` | Adds System and follows the device |
| `src/components/ThemeToggle.tsx`, `ThemeToggle.test.tsx` | Deleted |
| `src/test/utils.tsx`, `setup.ts` | Fake session, `matchMedia`, `added_by` in sample records |
| `src/App.test.tsx`, `src/components/forms/forms.test.tsx`, other existing tests | Signed-in setup, each test under a second |
| New test files | See Proof |

### Part 5: End-to-end tests and test sign-in

| File | Change |
| --- | --- |
| `scripts/auth-stub.js` (new) | Stand-in for Supabase Auth with Node only: password and renewal tokens, sign-out, user, public keys |
| `scripts/dev-test.js` (new) | Starts the stand-in and the app on a freshly seeded SQLite file |
| `playwright.config.ts` | Starts the stand-in, sets every setting, signs in once and reuses the session |
| `e2e/auth.setup.ts`, `auth.spec.ts`, `search.spec.ts`, `menu.spec.ts` (new) | See Proof |
| `e2e/fixtures.ts` | Token on API requests; the stand-in is an allowed address |
| `e2e/screens.ts`, `theme.spec.ts`, `records.spec.ts`, `activities.spec.ts`, `dashboard.spec.ts`, `pipeline.spec.ts`, `start.spec.ts` | Theme through the menu; new screens; changes the above needs |

### Part 6: Deploy and docs

| File | Change |
| --- | --- |
| `render.yaml` (new) | One free web service: builds with `npm ci && npm run build`, runs `npm start`, health check `/api/health`, Node and Python versions, the four settings without values |
| `.claude/agents/ui-check.md` | Uses `dev:test` on port 5273, may type into the sign-in form, never opens the real app |
| `docs/specs/architecture.md`, `operations.md` | Add `pyjwt` and `python-dotenv` to the libraries; anything the build settles |
| `docs/TECH_STACK.md` | Supabase and Render are in use; SQLite remains for tests and local use |
| `docs/STATUS.md` | Progress after each phase, the only part that writes it |

## Order of work

Each phase ends with `npm run check` passing and `docs/STATUS.md` updated. Tests are written with the code they cover. Within a phase, parts run in the order listed; parts joined by "and" can run at the same time. The checks are expected to fail until all of a phase's parts are in.

### Phase 1: Sign-in and the database

1. Setup: dependencies, scripts, `.gitleaks.toml`. Make the current slow tests faster before adding any (the slowest Vitest test takes 992 ms and the slowest pytest test 780 ms).
2. Database: settings, clock, migration, seeding.
3. API: token check, people, who added and changed, locking.
4. Frontend and end-to-end: sign-in screen, token on requests, "Added by", team time; the stand-in and signed-in tests. The "Dark mode" toggle stays for now.
5. Run against Supabase (needs the owner's steps below).

**Exit:** criteria 1, 2 and 3 of the intent.

The owner's steps, which no agent can do:

- Fill `.env` with the four settings, using the session pooler connection string.
- In Supabase, turn off new sign-ups and anonymous sign-ins.
- Add each person, and set `name` in their user metadata. If the dashboard has no field for it, set it in the SQL editor.

### Phase 2: Search

1. API: search service and route.
2. Frontend: top bar and search box.
3. End-to-end: `search.spec.ts`.

**Exit:** criterion 4.

### Phase 3: User menu

1. Frontend: menu, initials, System theme; remove the toggle.
2. End-to-end: `menu.spec.ts`; move the theme tests to the menu.

**Exit:** criterion 5.

### Phase 4: Deploy and finish

1. API and frontend are already able to serve a build; add `render.yaml` and the docs.
2. Run `npm run build`, then `npm start`, against Supabase and go through the checks by hand.
3. Compare with every spec line touched, run `ui-check`, review, then follow `docs/IMPROVE.md`.
4. The owner creates the Render service from `render.yaml`, in the same region as the Supabase project, and enters the settings.

**Exit:** criterion 6.

## Risks

| Risk | Handling |
| --- | --- |
| The publishable key reads or writes tables through Supabase's own API | Row level security in the migration, a test of the Postgres SQL, and Supabase's security advisors after the first start |
| Anyone signs up with the publishable key and gets in | Owner turns sign-ups off; checked by hand |
| Tests or `ui-check` reach the real database | `.env` off in every test run, settings cleared or set explicitly, `ui-check` on its own port |
| Postgres behaves differently, and no automated test runs on it | Known gaps fixed here: fixed seed ids, 32-bit money (over $21m fails), id range, concurrent moves. The hand checks cover the rest |
| `gitleaks dir` flags the secrets in `.env` or the built files, failing `npm run check` | `.gitleaks.toml` skips both; the git history scan still covers commits |
| Unit tests pass 1 second once every screen has a top bar | Speed up first, check durations each phase. No timeout is set, as CI is slower |
| Render free cannot reach Supabase's direct address (IPv6) | Session pooler address |
| Render and Supabase free plans sleep or pause when idle | Accepted; noted in `docs/STATUS.md` |
| Each card renumbered or query is a round trip to Supabase | Batched renumbering; same region |
| Records already in a local SQLite file show "Sample data" | Accepted: they have no person |
| A removed person keeps access until their token expires, about an hour | Accepted |
| A person edits their own name in Supabase | Accepted: `created_by` still holds their id |
| `npm run dev` with `DATABASE_URL` set works on the team's live data | Said in `docs/STATUS.md`; remove the line from `.env` to use SQLite |
| `npm ci` on Render runs `lefthook install` and may fail | Check on the first deploy; skip the hook when `CI` or `RENDER` is set |

## Proof

### Unit tests (pytest)

| File | Proves |
| --- | --- |
| `test_config.py` | Defaults with nothing set; empty counts as unset; `ACCOUNTABLE_ENV_FILE=none` loads nothing; a Supabase URL uses psycopg |
| `test_migrations.py` | Empty database matches the tables; records survive the upgrade from 0001 and down again; Postgres SQL turns on row level security for every table; money is 64-bit |
| `test_seed.py` | Sample data is linked correctly and has no person; an emptied database stays empty; the Postgres rule fills only an empty database and refuses to reset |
| `test_auth.py` | Every route but health refuses a missing, expired, wrongly signed, wrong-issuer, wrong-audience or anonymous token; unreachable keys give 503; docs routes are gone |
| `test_attribution.py` | Create, edit, mark done, move and unlinking record the right person; renumbered cards don't; a request can't set the person; a new name shows on old records; no metadata shows the email |
| `test_search.py` | Part of a name, any case, accented letters, `%` and `_`, five per group in name order, empty query, long query |
| `test_time.py` | Today, late, overdue and close dates follow `TIME_ZONE` when UTC is on another day |
| `test_static.py` | The built app and record page addresses are served; unknown `/api` paths are 404; no file outside `dist` is served |
| Existing files | Still pass when signed in |

### Unit tests (Vitest)

| File | Proves |
| --- | --- |
| `pages/SignIn.test.tsx` | Sign in; wrong password message; Supabase unreachable notice |
| `components/SessionProvider.test.tsx` | Signed out shows sign-in on any address; sign-out and 401 clear the data |
| `api/client.test.ts` | The token is sent with each request |
| `lib/format.test.ts` | Today and now in the team's time zone across midnight and a clock change |
| `components/AddedBy.test.tsx` | Name, and "Sample data" for none |
| `components/Search.test.tsx` | Groups, "No matches", arrows, Enter, Escape, clearing after a choice |
| `components/UserMenu.test.tsx`, `lib/initials.test.ts` | Name and email shown, theme chosen and saved, sign-out; initials for one, two or three words and an email |
| `lib/theme.test.ts` | Light by default; System follows the device and changes with it |

### End-to-end tests (Playwright)

1. Signed out, every route shows the sign-in screen and every API route returns 401.
2. A wrong password is refused; the right one opens the page asked for; the session survives a reload.
3. A new record and activity show "Added by Test Person"; seeded ones show "Sample data".
4. Search finds an organization, a contact and a deal by part of a name in another case, and opens each by mouse and keyboard.
5. The menu chooses Light, Dark and System; the choice survives a reload with no light flash; System follows an emulated device change.
6. Signing out returns to the sign-in screen, and going back shows no data.
7. The contrast scan covers the sign-in screen, the menu and the search results.
8. The existing tests pass signed in, with no console errors beyond the expected refused sign-in.

### Checks by hand

| Check | Criterion |
| --- | --- |
| `npm run check` passes with `.env` filled and in CI with no settings | 1 |
| Durations: `uv run pytest --durations=10` and `npm test -w frontend -- --reporter=verbose` show nothing at 1 second or more | Intent constraint |
| On Supabase: first start seeds; add, edit, move and delete one of each; a deal over $25m saves; `npm run seed` changes nothing | 3, 6 |
| Supabase's security advisors report no open table; a REST request with the publishable key returns no rows; a sign-up request is refused | 2 |
| `npm run build` and `npm start`: sign in, reload a record page, search, switch theme, sign out | 2 to 6 |
