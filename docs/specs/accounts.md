# Spec: Sign-in and people

## 2.9 Sign-in and people

- **A1** Signing in uses Supabase Auth with an email and password. People are added in Supabase's dashboard. Public sign-ups and anonymous sign-ins are turned off there.
- **A2** Signed out, every page shows the sign-in screen and the API refuses every request except the health check. Signing in opens the page that was asked for.
- **A3** A wrong email or password shows "Email or password is incorrect". If Supabase cannot be reached, a notice says so.
- **A4** A person stays signed in across reloads and restarts. When the session can't be renewed, the sign-in screen returns.
- **A5** A person is shown by the `name` in their Supabase user metadata, or by their email if there is none. A changed name shows on their earlier records after they next use the app.
- **A6** Each organization, contact, deal and activity records who added it and who last changed it. The person comes from the checked token, never from the request.
- **A7** Editing, marking done, moving a card and being unlinked by a delete count as changes. Cards renumbered by another card's move do not.
- **A8** Record pages and every list of activities show who added each one. Sample records show "Sample data". Who last changed a record is stored and not shown.
- **A9** A menu under the person's initials, at the right of the top bar, shows their name and email, the theme choice (Light, Dark, System) and "Sign out". Signing out returns to the sign-in screen and clears the data held in the browser.

Initials are the first letters of the first and last words of the name, or the first letter of the email.
