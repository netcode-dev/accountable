# Spec: Screens and navigation

## 3.5 Screens

The dashboard and pipeline follow mockup D: `docs/mockups/d-dashboard.html` and `docs/mockups/d-pipeline.html`.

A fixed left sidebar links to the five sections. A top bar above each page holds the search box at the left and the initials menu at the right. It sits on the page background, with no line under it. Adding and editing happen in a dialog over the current page.

**Sign-in**: no sidebar or top bar. A centered panel on the page background holds the name "Accountable", the tagline "Sign in to see your sales.", Email and Password fields and a primary "Sign in" button, with errors inside the panel. There are no sign-up or password reset links.

| Route | Screen |
| --- | --- |
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | table, record page |
| `/contacts`, `/contacts/:id` | table with status filter, record page |
| `/deals`, `/deals/:id` | table, record page |
| `/pipeline` | board |

A signed-out visit to any route shows the sign-in screen at that address.

Every list has a short empty state, such as "No follow-ups due".
