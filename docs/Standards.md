Follow these coding guidelines:

-Be thoughtful and careful about naming things so that code is expressive and easy to read
-Dont comment out unused code: delete it
-Favor short funtions and methods with one purpose
-Make code readable so that only very short comments are needed, and mostly comment the why
-Clean abstractions with clear separation of concerns, but don't abstract before its needed
-Avoid brittle tests that are tied to implementation specifics

# Coding Standards: Essentials

## Layers

Dependencies point one way: `View → Controller → Service → Repository → data source`.

| Layer | Does | Does not |
|---|---|---|
| View | Renders a ViewModel | Query data, hold business logic |
| Controller | Authorize, validate input, call a service | Business logic, data access |
| Service | Business logic and orchestration | Know about HTTP or views |
| Repository | Read and write data | Make business decisions |
| Model | Carry data | Call services |

## Structure and naming

- Suffix by role: `XController`, `XService`, `XRepository`, `XViewModel`, `XDto`, `IX`.
- One public type per file.

## Design

- Inject dependencies through the constructor, as interfaces.
- One class has one reason to change.
- Write shared logic once; no copied blocks.
- Use constants instead of repeated strings.

## Security and errors

- Enforce authentication and authorization on the server, with attributes or filters.
- Protect state-changing requests against CSRF.
- Validate all input, including uploads.
- Never trust a file path from the client.
- Escape server data in the UI (`textContent`, not `innerHTML`).
- Handle exceptions globally, log them once and hide details from the user.

## Code comments

Add only short, high-value comments where they improve readability.

- One concise line describing WHAT a section of code does, not how it works.
- Use comments to separate logical blocks or explain non-obvious intent.
- Write in present tense, describing the current state of the code.
- Match the comment style already in the file (//, #, --, docstrings).

Preferred form:
// Validate input
// Build request payload
// Cache lookup
// Map API response
// Handle edge cases
// Clean up resources

Never write:
- History or changelog notes: "changed from X", "was previously", "added in v2",
  "removed the old loop", "refactored this".
- Anything referencing our conversation or the work session: "per your request",
  "fixed the bug you mentioned", "updated as discussed", "new implementation".
- Obvious comments restating the code.
- TODO/FIXME unless I explicitly ask for one.
- Decorative banners or multi-line preambles on ordinary functions.

The code must read as if it was always written this way. Assume the reader has no
access to the conversation or the diff.