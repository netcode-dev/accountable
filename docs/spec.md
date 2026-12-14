# Spec: Accountable

This spec describes Accountable as it stands today: what it does and how it is built. It is the authority on the product. Each change updates it to match. The stack is set in `docs/TECH_STACK.md`, and the look in the brand skill (`.claude/skills/brand`).

## 1. Product

### 1.1 Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### 1.2 What Accountable is

A business management system: a sales CRM that is meant to grow into a full Business OS, including ERP. Today it is a complete sales CRM for one salesperson, running on their own computer, designed for a laptop or desktop screen. It has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline. It has a light mode, which is the default, and a dark mode.

### 1.3 Not included

Sign-in or several users, a record of who did what, access from other computers, following the device's dark mode setting, phone layouts, AI features, email, calendar or phone integrations, other currencies, reports beyond the dashboard, tags or custom fields, changing the pipeline stages, import or export.

## 2. Requirements

### 2.1 Records

Only a name is required for an organization, contact or deal.

| Record | Fields | Defaults |
| --- | --- | --- |
| Organization | name, website, industry, notes | |
| Contact | name, email, phone, job title, organization, status (Lead, Qualified, Customer) | status Lead |
| Deal | name, organization, main contact, stage, value (US dollars), probability, close date | stage New, value $0, probability from stage |
| Activity | type (Note, Call, Email), one contact or one deal, description, when it happened, follow-up date, done | when = now, done = no |

An activity requires a type, a description and a time. Value is zero or more. Probability is a whole number from 0 to 100.

### 2.2 Deal rules

| Stage | Usual probability |
| --- | --- |
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100% |
| Lost | 0% |

- **D1** A deal takes the new stage's usual probability when its stage changes. A probability set by hand stays until the next stage change.
- **D2** A deal keeps an expected close date and an actual close date. The close date shown is the actual date for Won and Lost deals, and the expected date for open ones.
- **D3** Moving to Won or Lost sets the actual close date to today. Reopening clears it, so the expected date shows again. Both can be edited.
- **D4** A deal is **late** when it is open and its expected close date is before today. Late deals stand out in tables and on pipeline cards.
- **D5** A stage change, from the board or a form, adds a timeline entry such as "Moved from Proposal to Negotiation". Creating a deal or reordering within a column adds none.
- **D6** Expected revenue is value × probability. Totals are summed first and rounded for display.
- **D7** An activity belongs to a contact or a deal, never both. Stage change entries cannot be edited or deleted.

### 2.3 Tables (Organizations, Contacts, Deals)

- **T1** Search box, sortable column headings, add button, and edit and delete on each row.
- **T2** No pagination. Hundreds of records of each kind stay comfortable.
- **T3** Contacts can also be filtered by status.
- **T4** Delete asks first and states what happens to linked records, with counts.

| Deleting | Unlinked and kept | Deleted with it |
| --- | --- | --- |
| Organization | its contacts and deals | |
| Contact | deals where they are main contact | activities logged on the contact |
| Deal | | activities logged on the deal |
| Activity | | the activity only |

### 2.4 Record pages

- **R1** Organization: details, contacts, deals.
- **R2** Contact: details, organization, deals, timeline.
- **R3** Deal: details, organization, main contact, timeline.
- **R4** A contact's timeline also shows activities from deals where they are the main contact, labelled with the deal name.
- **R5** Timelines are newest first. Activities can be logged, edited, deleted and marked done from them.

### 2.5 Pipeline

- **P1** One column for each of the six stages.
- **P2** Cards drag to any place in any column and stay there after a refresh.
- **P3** The board shows total value and expected revenue of open deals. Each column shows its own. Figures change as soon as a card moves.
- **P4** A deal can be added straight into a column, at that stage.
- **P5** A split bar shows each open stage's percentage of open value, and changes as soon as a card moves.

### 2.6 Dashboard

- **H1** Deals won and revenue won month by month.
- **H2** Open pipeline value and expected revenue.
- **H3** Sales funnel: each stage from New to Won totals the value of open and won deals at that stage or beyond. Lost deals are left out.
- **H4** Recent activity, including stage changes.
- **H5** Follow-ups not yet done, split into overdue (before today) and upcoming (today or later).
- **H6** At least one line chart, one bar chart and one pipeline visual. Charts cover the last 12 months including this one.
- **H7** Closing soon: the six open deals with the earliest expected close dates, so late ones come first. Deals with no close date are left out.

### 2.7 Running the app

- **N1** `npm run dev` starts everything on Mac, Linux and Windows. `npm install` is the one-time setup.
- **N2** The app needs no internet connection once installed. The API answers only requests addressed to `localhost` or `127.0.0.1`.
- **N3** Changes survive refresh and restart.
- **N4** `npm run seed` resets to the sample data.
- **N5** `npm test` runs all tests, using its own database, and fails if any test fails or unit test coverage is below 80%.
- **N6** `npm run check` also checks formatting (Prettier, ruff), lint (ESLint, ruff), a cyclomatic complexity of at most 15 per function, and secrets (gitleaks), before running `npm test`. `npm run check:quick` skips the end-to-end tests.
- **N7** In Claude Code, `npm run check:quick` runs when a turn ends if a non-Markdown file changed since the last pass, and a failure is sent back to the agent once. The `reviewer` subagent can only run Bash commands that read.

### 2.8 Light and dark mode

- **M1** A "Dark mode" toggle at the bottom of the sidebar switches modes on every page. The change shows at once.
- **M2** Light mode is the default, whatever the device's own setting.
- **M3** The choice is remembered in the browser, across reloads and restarts. A page opened in dark mode does not flash light first.
- **M4** The whole app follows the mode, including charts, tooltips, dialogs, dropdowns, notices and empty states.
- **M5** All text in dark mode meets WCAG AA contrast: 4.5:1 for normal text and 3:1 for large text, including text on colored fills.

## 3. Design

### 3.1 Architecture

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

### 3.2 Libraries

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

### 3.3 Data model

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

### 3.4 API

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

### 3.5 Screens

The dashboard and pipeline follow mockup D: `docs/mockups/d-dashboard.html` and `docs/mockups/d-pipeline.html`.

A fixed left sidebar links to the five sections, with the "Dark mode" toggle at its bottom. Adding and editing happen in a dialog over the current page.

| Route | Screen |
| --- | --- |
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | table, record page |
| `/contacts`, `/contacts/:id` | table with status filter, record page |
| `/deals`, `/deals/:id` | table, record page |
| `/pipeline` | board |

**Dashboard**, top to bottom:

1. Header with the date in a tagline ("Here is how sales are going.") and an "Add deal" button.
2. Four figures: open pipeline with the open deal count, expected revenue, revenue won this month and deals won this month, each with last month's figure.
3. Line chart of revenue won, and bar chart of deals won, over the last 12 months including this one.
4. Sales funnel (centered bars with the value at each stage) beside Closing soon, half the width each. Closing soon shows name, organization, stage, close date, value and the "Late" label.
5. Follow-ups (overdue first, each with a "Mark done" button) beside the 10 latest activities.

**Record pages** show details in a panel on the left and linked records and the timeline on the right, with a "Log activity" button.

**Pipeline**: a header with the tagline "Every open deal, stage by stage.", board totals and an add button in a Midnight panel at the top right, then the split bar across the full width. Each column is a white panel with its stage name in a colored pill, an add button, value in large short form (`$178k`), deal count and expected revenue. Cards show deal name, organization, value, probability and close date. New cards go to the top of their column. A move shows at once and is undone with a notice if saving fails. On a laptop the board scrolls sideways and long columns scroll.

Every list has a short empty state, such as "No follow-ups due".

### 3.6 Look and feel

Brand tokens in `theme.css`. Every color is a token there with a value for each mode, and components do not set their own mode overrides.

| Use | Light | Dark |
| --- | --- | --- |
| Page background | `#F0F4F5` | `#04232E` |
| Panels, cards in them, dialogs | white, rounded, no outline | black `#000000`, rounded, no outline |
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Muted text | `#4B6A76` | `#8FA9B3` |
| Chart tooltips | white, thin `#CCCCCC` outline, square corners | black, thin `#12323D` outline, square corners |
| Input, pipeline card and table stripe fills | page color | page color |
| Dropdown menus | white | `#04232E` |
| Hover fill | Sea Mist, or page color in menus | `#0B3545` |
| Chart gridlines | `#E3EAEC` | `#12323D` |
| Sidebar | Midnight with Sea Mist text | same as light |
| Primary buttons | Sea Green `#06D6A0`, Midnight text | same as light |
| Secondary actions | Marigold `#FFC145`, Midnight text | same as light |
| Delete and "Late" | Raspberry `#EF476F`, white bold text | Raspberry, black bold text |
| Information notices | Cerulean `#118AB2`, white text | Cerulean, black text |
| Selected filter | Midnight, white text | Sea Mist, Midnight text |
| Green text | `#04795A` | Sea Green `#06D6A0` |
| Amber text | `#8A5A00` | Marigold `#FFC145` |
| Late card and delete hover tint | `#FDE5EB` | `#3D0F1B` |
| Lead and note tint | `#FFF0CF` | `#3A2C05` |
| Qualified and email tint | `#DCEFF5` | `#0B3545` |
| Customer and call tint | `#D3F8EE` | `#04382B` |

Stage colors, used on the board, tables and funnel:

| Stage | Fill | Text in light | Text in dark |
| --- | --- | --- | --- |
| New | Sea Green | Midnight | Midnight |
| Qualified | Marigold | Midnight | Midnight |
| Proposal | Coral `#F78C6B` | Midnight | Midnight |
| Negotiation | Cerulean | white | black |
| Won | Violet `#7B5EA7` | white | white |
| Lost | grey `#8A9BA2` | Midnight | black |

Violet is an addition to the brand colors, so Raspberry stays reserved for alerts.

- Instrument Sans for headings and body, Instrument Serif for page taglines, JetBrains Mono for numbers.
- Stage order, colors and usual probabilities are defined once in the frontend, in `lib/stages.ts`.
- Money reads as `$12,500`. Dates read as `10 Dec 2026`.
- A late deal has a "Late" label as well as color.
- No single-edge borders and little use of gradients.
- Wording is plain business English with short labels and no exclamation marks.

### 3.7 Sample data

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
