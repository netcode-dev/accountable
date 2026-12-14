# Spec: Dashboard

## 2.6 Dashboard

- **H1** Deals won and revenue won month by month.
- **H2** Open pipeline value and expected revenue.
- **H3** Sales funnel: each stage from New to Won totals the value of open and won deals at that stage or beyond. Lost deals are left out.
- **H4** Recent activity, including stage changes, each with who added it.
- **H5** Follow-ups not yet done, split into overdue (before today) and upcoming (today or later), each with who added it.
- **H6** At least one line chart, one bar chart and one pipeline visual. Charts cover the last 12 months including this one.
- **H7** Closing soon: the six open deals with the earliest expected close dates, so late ones come first. Deals with no close date are left out.

**Dashboard**, top to bottom:

1. Header with the date in a tagline ("Here is how sales are going.") and an "Add deal" button.
2. Four figures: open pipeline with the open deal count, expected revenue, revenue won this month and deals won this month, each with last month's figure.
3. Line chart of revenue won, and bar chart of deals won, over the last 12 months including this one.
4. Sales funnel (centered bars with the value at each stage) beside Closing soon, half the width each. Closing soon shows name, organization, stage, close date, value and the "Late" label.
5. Follow-ups (overdue first, each with a "Mark done" button) beside the 10 latest activities.
