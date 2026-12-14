# Spec: Records, tables and record pages

## 2.1 Records

Only a name is required for an organization, contact or deal.

| Record | Fields | Defaults |
| --- | --- | --- |
| Organization | name, website, industry, notes | |
| Contact | name, email, phone, job title, organization, status (Lead, Qualified, Customer) | status Lead |
| Deal | name, organization, main contact, stage, value (US dollars), probability, close date | stage New, value $0, probability from stage |
| Activity | type (Note, Call, Email), one contact or one deal, description, when it happened, follow-up date, done | when = now, done = no |

An activity requires a type, a description and a time. Value is zero or more. Probability is a whole number from 0 to 100.

Every record and activity also holds who added it and who last changed it (A6). When two people save the same record, the last save wins.

## 2.3 Tables (Organizations, Contacts, Deals)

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

## 2.4 Record pages

- **R1** Organization: details, contacts, deals.
- **R2** Contact: details, organization, deals, timeline.
- **R3** Deal: details, organization, main contact, timeline.
- **R4** A contact's timeline also shows activities from deals where they are the main contact, labelled with the deal name.
- **R5** Timelines are newest first. Activities can be logged, edited, deleted and marked done from them.
- **R6** The details panel shows "Added by" with the person's name, and each timeline entry shows who added it.

**Record pages** show details in a panel on the left and linked records and the timeline on the right, with a "Log activity" button.
