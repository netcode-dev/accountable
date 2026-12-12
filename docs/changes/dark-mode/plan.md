# Plan: dark mode

Builds section 2.8 (M1 to M5) and 3.6 of `docs/spec.md`, for the intent in `docs/changes/dark-mode/intent.md`. Frontend only: no API, database or dependency changes.

## Approach

- `theme.css` holds every color. Tailwind utilities read CSS variables, so `:root[data-theme="dark"]` changes values without `dark:` classes in components.
- `white`, `midnight` and `mist` keep their values in both modes, because the sidebar, board totals and brand fills use them. Surfaces and text that change get their own tokens.
- Tokens that only carry a changing role are overridden in place: `page`, `slate` (muted text), `sea-ink`, `amber-ink` and `late`.

| New token | Used for | Light | Dark |
| --- | --- | --- | --- |
| `ink` | page and panel text | `#073B4C` | `#CDD8DB` |
| `panel` | panels, columns, dialogs | white | `#000000` |
| `menu` | dropdown, chart tooltip | white | `#04232E` |
| `hover` | hover on quiet and icon buttons | `#CDD8DB` | `#0B3545` |
| `menu-hover` | menu highlight, bar chart cursor | `#F0F4F5` | `#0B3545` |
| `grid` | chart gridlines | `#E3EAEC` | `#12323D` |
| `tooltip-edge` | chart tooltip border | `#CCCCCC` | `#12323D` |
| `selected`, `selected-ink` | status filter | Midnight, white | Sea Mist, Midnight |
| `on-raspberry`, `on-cerulean` | text on those fills | white | black |
| `on-lost` | text on grey | Midnight | black |
| `tint-amber`, `tint-blue`, `tint-green` | status and activity badges | `#FFF0CF`, `#DCEFF5`, `#D3F8EE` | `#3A2C05`, `#0B3545`, `#04382B` |

## Files that change

| Path | Change | Phase |
| --- | --- | --- |
| `frontend/src/theme.css` | New tokens, dark values, `color-scheme: dark`; `.panel`, `.btn-quiet`, `.btn-danger`, `body` use tokens | 2, 4 |
| `frontend/src/lib/stages.ts` | Stage `color` and `ink` become `var(--color-…)` | 2 |
| `frontend/src/components/ui.tsx` | Late, status and activity badges use tokens | 2 |
| `frontend/src/components/Modal.tsx`, `Notices.tsx` | Dialog surface and notice text | 2 |
| `frontend/src/components/DataTable.tsx`, `Timeline.tsx` | Icon button hover | 2 |
| `frontend/src/components/forms/SelectInput.tsx` | Menu surface and highlight | 2 |
| `frontend/src/components/board/Column.tsx` | Column surface | 2 |
| `frontend/src/components/charts/WonCharts.tsx` | Axis, grid, series, labels, cursor and tooltip use tokens | 2 |
| `frontend/src/pages/Contacts.tsx` | Selected filter | 2 |
| `frontend/src/lib/theme.ts` (new) | Read, apply and save the choice | 3 |
| `frontend/src/components/ThemeToggle.tsx` (new) | "Dark mode" switch with a Lucide icon | 3 |
| `frontend/src/components/Layout.tsx` | Full-height sidebar with the toggle at the bottom | 3 |
| `frontend/index.html` | Inline script that applies the saved choice before the app loads | 3 |
| `frontend/src/lib/theme.test.ts`, `components/ThemeToggle.test.tsx`, `theme.test.ts` (new) | Vitest | 3, 4 |
| `e2e/theme.spec.ts` (new) | Playwright | 3, 4 |
| `docs/changes/dark-mode/*.png` (new) | Dashboard and pipeline in both modes | 5 |
| `docs/STATUS.md` | Progress | every phase |

## Order of work

Each phase ends with `npm run check` passing and `docs/STATUS.md` updated. Tests are written in the same phase as the code they cover.

### Phase 1: Light baseline

1. Before any app code changes, write a temporary Playwright spec that screenshots every route, an open dialog, an open dropdown, a chart tooltip and a notice.
2. Keep the spec and its images out of the commit.

**Exit:** two runs on a fresh seed match each other.

### Phase 2: Tokens, no visible change

1. Add the new tokens to `theme.css` with their light values, in `@theme static` so that variables used only from TypeScript are still emitted.
2. Replace every color literal and mode-dependent utility in the components listed above.

**Exit:** the baseline screenshots match, and no hex color is left in `frontend/src` outside `theme.css`.

### Phase 3: Toggle and memory

1. `lib/theme.ts` sets `data-theme` and `color-scheme` on `<html>` and keeps the choice in `localStorage`. Anything but a saved `dark` means light, and blocked storage does not stop the app.
2. Add the toggle to the sidebar.
3. Add the inline script to `index.html`, using the same storage key.

**Exit:** the switch is remembered after a reload, with no light flash. Light screenshots match, with the toggle masked.

### Phase 4: Dark values

1. Add the `:root[data-theme="dark"]` block.
2. Add the contrast tests, then check each route, dialog, dropdown, tooltip, notice and empty state by eye. Pay attention to dialog edges against the dimmed page.
3. Update `docs/spec.md` if a value has to change.

**Exit:** M1 to M5 hold.

### Phase 5: Finish

1. Save `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` in this folder, from seeded data.
2. Run the light comparison a last time, then delete the temporary spec.
3. After review fixes and before the merge, follow `docs/IMPROVE.md`.

**Exit:** the three success criteria in the intent are met.

## Risks

| Risk | Handling |
| --- | --- |
| Light mode shifts while colors move to tokens | Phase 2 is separate, and compared against the baseline |
| Seeded data differs between screenshot runs | Take both sets on the same day; mask anything that still varies |
| A color is missed and stays light in dark mode | Search for literals; the contrast scan in `e2e` catches unreadable text |
| `var()` does not resolve in a Recharts attribute | E2E test reads the computed chart colors in both modes |
| Light flash on load, as Vite adds CSS from JavaScript | The inline script sets `color-scheme` as well as `data-theme` |
| The storage key differs between `index.html` and `theme.ts` | The reload test fails if they differ |
| Black dialogs and menus are hard to tell from a dark page | Judge in phase 4; a change to surfaces needs your agreement and a spec update |

## Proof

### Unit tests (Vitest)

| File | Proves |
| --- | --- |
| `lib/theme.test.ts` | Light by default; a saved `dark` is read; other values mean light; applying sets the attribute and `color-scheme` and saves; blocked storage is harmless |
| `components/ThemeToggle.test.tsx` | The switch shows the current mode, and a click changes and saves it |
| `theme.test.ts` | Every dark text and background pair read from `theme.css` is at least 4.5:1 |

### End-to-end tests (Playwright, `e2e/theme.spec.ts`)

1. The app starts light, even when the device prefers dark.
2. The toggle turns dark mode on and off, and the page background changes at once.
3. Dark mode survives a reload, and so does switching back to light.
4. With the app script held back, a reload is already marked dark.
5. The toggle is on all five sections and on each kind of record page.
6. In dark mode, a dialog, a dropdown, a chart, its tooltip and a notice use the dark colors.
7. A contrast scan of all visible text on each route and overlay finds nothing below 4.5:1, or 3:1 for large text.

The existing tests pass unchanged, and every test fails on a console error.

### Checks by hand

- Light screenshots match the baseline, apart from the toggle.
- The four saved screenshots look right.
- `npm run check` passes.
