# Spec: Architecture, data and API

## 3.1 Architecture

```
Browser (React) --/api JSON + token--> FastAPI --SQLAlchemy Core--> Postgres on Supabase
      |                                   |
      +---- sign in ----> Supabase Auth <-+ token check
```

In development, Vite serves the frontend on port 5173 and proxies `/api` to FastAPI on port 8000. Both listen on localhost only. Deployed, FastAPI serves the built frontend and the API from one Render web service. Any path outside `/api` that is not a built file returns the app, so links to record pages work.

The browser gets the Supabase URL and publishable key when the frontend is built. It holds no other key and never reads the database itself.

```
package.json            root scripts; frontend is a workspace
pyproject.toml, uv.lock
render.yaml             the Render service
backend/
  app/
    main.py             FastAPI app and startup
    db.py               engine and table definitions
    auth.py             token check
    schemas.py          request and response models
    routes/             organizations, contacts, deals, activities, dashboard, search, me
    services/           deal rules, deletes, dashboard figures, search
    seed.py             sample data
  migrations/           Alembic revisions
  tests/
frontend/
  src/
    api/                generated types, typed client and query hooks
    lib/                formats, stages and other shared logic
    components/         table, dialogs, forms, timeline, layout, search, user menu
    pages/              one per route
    theme.css           brand tokens for both modes
e2e/
data/accountable.db     used when DATABASE_URL is not set, ignored by git
```

## 3.2 Libraries

| Need | Library |
| --- | --- |
| Routing | React Router |
| Server data and optimistic updates | TanStack Query |
| Tables, search, sort, filter | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (core and sortable) |
| Dialogs, selects, menus | Radix UI |
| Forms | React Hook Form |
| Styling | Tailwind CSS with brand tokens |
| Icons | Lucide |
| Fonts, bundled with the app | Fontsource |
| Start both servers | concurrently |
| Database migrations | Alembic |
| API types for the frontend | openapi-typescript |
| Sign-in in the browser | supabase-js |
| Postgres driver | psycopg |
| Token checks against Supabase's public keys | PyJWT |
| Reading `.env` | python-dotenv, and Node's own parser in Vite |
| Time zone data on Windows | tzdata |

## 3.3 Data model

All tables have an `id` and `created_at`. The `id` is an integer, except in `users`, where it is the Supabase user id. Dates and times are in the team's time zone.

| Table | Columns |
| --- | --- |
| `users` | name, email |
| `organizations` | name, website, industry, notes |
| `contacts` | name, email, phone, job_title, organization_id (nullable), status |
| `deals` | name, organization_id (nullable), contact_id (nullable), stage, value_cents, probability, expected_close_date, actual_close_date, position |
| `activities` | type, contact_id, deal_id, description, occurred_at, follow_up_date, done |

- The four record tables also have `created_by` and `updated_by`, pointing at `users`. Empty means sample data.
- A person's row in `users` is added or updated from their token when they use the app.
- On Postgres, every table, including Alembic's, has row level security on and no policies, so the publishable key can't read or write data through Supabase's own API. The backend connects as the tables' owner.
- An activity has exactly one of `contact_id` or `deal_id`.
- `type` is `note`, `call`, `email` or `stage_change`.
- `position` is the card's order within its stage, counting from 0.
- Unlinking and deleting linked records is done in `services/`, in one transaction.
- The database is the one at `DATABASE_URL`. Without it, it is the SQLite file at `ACCOUNTABLE_DB`, defaulting to `data/accountable.db`.
- Schema changes are Alembic migrations, applied at startup, so existing data is kept.
- The theme choice is kept in the browser's `localStorage`, not in the database, so `npm run seed` leaves it alone.

## 3.4 API

| Method and path | Purpose |
| --- | --- |
| `GET`, `POST /api/organizations` | list, create |
| `GET`, `PATCH`, `DELETE /api/organizations/{id}` | detail with contacts and deals |
| `GET`, `POST /api/contacts` | list, create |
| `GET`, `PATCH`, `DELETE /api/contacts/{id}` | detail with deals and timeline |
| `GET`, `POST /api/deals` | list, create |
| `GET`, `PATCH`, `DELETE /api/deals/{id}` | detail with timeline |
| `POST /api/deals/{id}/move` | `{stage, position}` from the board |
| `POST /api/activities` | log an activity |
| `PATCH`, `DELETE /api/activities/{id}` | edit, mark done, delete |
| `GET /api/dashboard` | all dashboard figures |
| `GET /api/search?q=` | matching organizations, contacts and deals |
| `GET /api/me` | the signed-in person and the team's time zone |
| `GET /api/health` | health check, open without signing in |

- Every request except the health check carries the Supabase access token in the `Authorization` header. A missing, invalid or expired token returns 401.
- Records and activities are returned with the name of who added them. Requests cannot set who added or changed anything.
- The frontend's API types are generated from FastAPI's OpenAPI schema and committed.
- Detail responses include the linked records, which also provide the counts for delete confirmations.
- A missing record returns 404 and invalid input returns 422. The frontend shows the message by the field or in a notice.
- Changing a deal's stage with no probability applies the usual one. The deal form updates the probability field when the stage changes, so the user can adjust it before saving.
- `move` renumbers the affected columns and applies D1, D3 and D5.
- Edits that change a stage through `PATCH` follow the same rules and place the card at the top of its new column.
