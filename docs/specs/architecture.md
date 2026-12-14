# Spec: Architecture, data and API

## 3.1 Architecture

```
Browser (React) --/api JSON--> FastAPI --SQLAlchemy Core--> SQLite file
```

In development, Vite serves the frontend on port 5173 and proxies `/api` to FastAPI on port 8000. Both listen on localhost only.

```
package.json            root scripts; frontend is a workspace
pyproject.toml, uv.lock
backend/
  app/
    main.py             FastAPI app and startup
    db.py               engine and table definitions
    schemas.py          request and response models
    routes/             organizations, contacts, deals, activities, dashboard
    services/           deal rules, deletes, dashboard figures
    seed.py             sample data
  migrations/           Alembic revisions
  tests/
frontend/
  src/
    api/                generated types, typed client and query hooks
    lib/                formats, stages and other shared logic
    components/         table, dialogs, forms, timeline, layout
    pages/              one per route
    theme.css           brand tokens for both modes
e2e/
data/accountable.db     created on first start, ignored by git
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
| Fonts, bundled for offline use | Fontsource |
| Start both servers | concurrently |
| Database migrations | Alembic |
| API types for the frontend | openapi-typescript |

## 3.3 Data model

All tables have an integer `id` and `created_at`. Dates and times are the computer's local time.

| Table | Columns |
| --- | --- |
| `organizations` | name, website, industry, notes |
| `contacts` | name, email, phone, job_title, organization_id (nullable), status |
| `deals` | name, organization_id (nullable), contact_id (nullable), stage, value_cents, probability, expected_close_date, actual_close_date, position |
| `activities` | type, contact_id, deal_id, description, occurred_at, follow_up_date, done |

- An activity has exactly one of `contact_id` or `deal_id`.
- `type` is `note`, `call`, `email` or `stage_change`.
- `position` is the card's order within its stage, counting from 0.
- Unlinking and deleting linked records is done in `services/`, in one transaction.
- The database path comes from `ACCOUNTABLE_DB`, defaulting to `data/accountable.db`.
- Schema changes are Alembic migrations, applied at startup, so existing data is kept.
- The light or dark choice is kept in the browser's `localStorage`, not in the database, so `npm run seed` leaves it alone.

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

- The frontend's API types are generated from FastAPI's OpenAPI schema and committed.
- Detail responses include the linked records, which also provide the counts for delete confirmations.
- A missing record returns 404 and invalid input returns 422. The frontend shows the message by the field or in a notice.
- Changing a deal's stage with no probability applies the usual one. The deal form updates the probability field when the stage changes, so the user can adjust it before saving.
- `move` renumbers the affected columns and applies D1, D3 and D5.
- Edits that change a stage through `PATCH` follow the same rules and place the card at the top of its new column.
