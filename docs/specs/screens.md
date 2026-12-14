# Spec: Screens and navigation

## 3.5 Screens

The dashboard and pipeline follow mockup D: `docs/mockups/d-dashboard.html` and `docs/mockups/d-pipeline.html`.

A fixed left sidebar links to the five sections, with the "Dark mode" toggle at its bottom. Adding and editing happen in a dialog over the current page.

| Route | Screen |
| --- | --- |
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | table, record page |
| `/contacts`, `/contacts/:id` | table with status filter, record page |
| `/deals`, `/deals/:id` | table, record page |
| `/pipeline` | board |

Every list has a short empty state, such as "No follow-ups due".
