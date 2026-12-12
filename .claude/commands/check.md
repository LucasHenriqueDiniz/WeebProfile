---
description: Run the repo's quality gate (format, lint, typecheck, tests). Use before a commit or PR, or when asked whether the code is ready.
---

```bash
pnpm check
```

It chains `format:check`, `lint`, `typecheck` and `test` with `&&`, so it stops at the first failure. If one fails, run the remaining ones on their own (`pnpm lint`, `pnpm typecheck`, `pnpm test`) so the report covers all four.

Report what passed and list each error with file and line.
