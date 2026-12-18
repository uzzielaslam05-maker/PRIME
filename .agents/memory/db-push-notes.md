---
name: DB push notes
description: Gotchas when running drizzle-kit push in this project.
---

## Interactive prompts
`drizzle-kit push` prompts when adding unique constraints to tables with existing rows. Two options:
1. Use `--force` flag: `pnpm --filter @workspace/db run push --force` — skips prompts, applies without truncating
2. Pre-truncate the affected table via `executeSql({ sqlQuery: "TRUNCATE TABLE <name> RESTART IDENTITY CASCADE" })` then run push normally

**Why:** The sandbox shell doesn't support piping interactive input — commands waiting on TTY input get terminated. Always use `--force` or clear data first.
