# Spec: Look and feel

## 2.8 Light and dark mode

- **M1** The user menu offers Light, Dark and System. The change shows at once on every page.
- **M2** Light is the default. System follows the device's setting, including while the app is open.
- **M3** The choice is remembered in the browser, across reloads, restarts and signing out. A page opened in dark mode does not flash light first. The sign-in screen follows the choice too.
- **M4** The whole app follows the mode, including charts, tooltips, dialogs, dropdowns, search results, menus, notices and empty states.
- **M5** All text in dark mode meets WCAG AA contrast: 4.5:1 for normal text and 3:1 for large text, including text on colored fills.

## 3.6 Look and feel

Brand tokens in `theme.css`. Every color is a token there with a value for each mode, and components do not set their own mode overrides.

| Use | Light | Dark |
| --- | --- | --- |
| Page background | `#F0F4F5` | `#04232E` |
| Panels, cards in them, dialogs | white, rounded, no outline | black `#000000`, rounded, no outline |
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Muted text | `#4B6A76` | `#8FA9B3` |
| Chart tooltips | white, thin `#CCCCCC` outline, square corners | black, thin `#12323D` outline, square corners |
| Input, pipeline card and table stripe fills | page color | page color |
| Search box, which sits on the page itself | panel color | panel color |
| Dropdown menus | white | `#04232E` |
| Hover fill | Sea Mist, or page color in menus | `#0B3545` |
| Chart gridlines | `#E3EAEC` | `#12323D` |
| Sidebar | Midnight with Sea Mist text | same as light |
| Primary buttons | Sea Green `#06D6A0`, Midnight text | same as light |
| Secondary actions | Marigold `#FFC145`, Midnight text | same as light |
| Delete and "Late" | Raspberry `#EF476F`, white bold text | Raspberry, black bold text |
| Information notices | Cerulean `#118AB2`, white text | Cerulean, black text |
| Selected filter | Midnight, white text | Sea Mist, Midnight text |
| Initials circle, chosen theme | Midnight, white text | Sea Mist, Midnight text |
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
- "Added by" and names on timeline entries use muted text.
- No single-edge borders and little use of gradients.
- Wording is plain business English with short labels and no exclamation marks.
