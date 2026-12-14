# Spec: Search

## 2.10 Search

- **Q1** A search box in the top bar of every signed-in page finds organizations, contacts and deals by any part of their name.
- **Q2** Search ignores case, including accented letters, and works the same on SQLite and Postgres. Characters such as `%` and `_` are matched as typed.
- **Q3** Results appear while typing, grouped as Organizations, Contacts and Deals, up to five in each, in name order. No result shows "No matches".
- **Q4** Choosing a result, by click or with the arrow keys and Enter, opens its record page and clears the box. Escape closes the results.
- **Q5** The search boxes on the tables still filter only their own table.
