# Status

The MVP is built as `docs/plan.md` sets out, phases 1 to 7 and the agent's part of phase 8. `npm test` passes. The dashboard and pipeline have been compared with mockup D in the browser and matched to it. What is left is the owner's human verification at the end of the plan.

## Run the app

Needs Node.js 24 or later, [uv](https://docs.astral.sh/uv/), and Google Chrome for the tests.

- `npm install`: one-time setup, and again after dependencies change
- `npm run dev`: start the app, then open http://localhost:5173
- `npm run seed`: reset to the sample data
- `npm test`: type checks, pytest, Vitest and Playwright
- `npm run types`: regenerate the frontend's API types after changing the API

Data is kept in `data/accountable.db`. Schema changes are new Alembic revisions: `uv run alembic revision --autogenerate -m "..."`.

## Notes

- Dropdowns are the browser's own; Radix UI is used for dialogs.
- With 500 deals the board is usable but dragging is less smooth.
- Mac and Linux are untested.
