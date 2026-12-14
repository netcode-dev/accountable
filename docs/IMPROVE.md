# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Add the review's findings and their status to "Review findings" in `docs/STATUS.md`.
2. For a mistake that has happened twice, counting earlier changes' findings in `docs/STATUS.md`, add the correction to AGENTS.md or docs/Review.md, or suggest a change to docs/Standards.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date, starting with `docs/spec.md`, `docs/specs/` and `docs/STATUS.md`.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

A change to a file in `.claude/agents/` reaches that agent only in a new session. Until then, put the new instructions in the agent's prompt.
