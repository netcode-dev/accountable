# Spec: Accountable

This spec describes Accountable as it stands today: what it does and how it is built. It is the authority on the product. This file summarizes the whole product, and the files in `docs/specs/` hold the detail for each area. Each change updates them to match. The stack is set in `docs/TECH_STACK.md`, and the look in the brand skill (`.claude/skills/brand`).

## 1. Product

### 1.1 Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### 1.2 What Accountable is

A business management system: a sales CRM that is meant to grow into a full Business OS, including ERP. Today it is a sales CRM for a small team, who share one copy of it on the web, designed for a laptop or desktop screen. Everyone signs in and works on the same organizations, contacts and deals, and each record and activity shows who added it. It has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline, a search box that finds any organization, contact or deal, and a light and a dark mode.

### 1.3 Not included

Roles and permissions (everyone can do everything), a sign-up page, signing in with Google or magic links, password reset, a history of changes, seeing other people's changes live, offline use, moving data from a local database to Supabase, phone layouts, AI features, email, calendar or phone integrations, other currencies, reports beyond the dashboard, tags or custom fields, changing the pipeline stages, import or export.

## Index

| File | Covers | Sections |
| --- | --- | --- |
| [specs/accounts.md](specs/accounts.md) | Sign-in, people, who added what, the user menu | 2.9 (A1 to A9) |
| [specs/search.md](specs/search.md) | The search box in the top bar | 2.10 (Q1 to Q5) |
| [specs/records.md](specs/records.md) | Organizations, contacts and activities: fields, tables, deleting, record pages, timelines | 2.1, 2.3, 2.4 |
| [specs/deals.md](specs/deals.md) | Stages, probability, close dates, late deals, stage history | 2.2 (D1 to D8) |
| [specs/pipeline.md](specs/pipeline.md) | The board and its screen | 2.5 (P1 to P5) |
| [specs/dashboard.md](specs/dashboard.md) | Dashboard figures, charts and layout | 2.6 (H1 to H7) |
| [specs/screens.md](specs/screens.md) | Sidebar, top bar, sign-in screen, dialogs, routes, empty states | 3.5 |
| [specs/look-and-feel.md](specs/look-and-feel.md) | Light and dark mode, colors, fonts, formats, wording | 2.8 (M1 to M5), 3.6 |
| [specs/architecture.md](specs/architecture.md) | Architecture, libraries, data model, API | 3.1 to 3.4 |
| [specs/operations.md](specs/operations.md) | Running and deploying the app, settings, sample data, testing | 2.7 (N1 to N9), 3.7, 4 |
