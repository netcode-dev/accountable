# Spec: Deals

## 2.2 Deal rules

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
- **D5** A stage change, from the board or a form, adds a timeline entry such as "Moved from Proposal to Negotiation". Creating a deal or reordering within a column adds none. The entry is added by the person who changed the stage.
- **D6** Expected revenue is value × probability. Totals are summed first and rounded for display.
- **D7** An activity belongs to a contact or a deal, never both. Stage change entries cannot be edited or deleted.
- **D8** "Today" is the date in the team's time zone, wherever the server or the viewer is.
