---
description: Audit the current diff, or the files given, for this project's own secret-handling rules. Use before merging changes to secrets, plugin fetchers, logging, or API routes.
argument-hint: [files]
---

Audit $ARGUMENTS, or the current diff when nothing is given, for security issues specific to this project:

- `essentialConfig` values being serialized or returned in HTTP responses
- API keys or tokens in `requiredFields` instead of `essentialConfigKeys`
- Any `CLERK_SECRET_KEY`, `CRON_SECRET`, `INTERNAL_SECRET`, `SECRETS_ENCRYPTION_KEY`, `STEAM_API_KEY`, `plugin_secrets` value, or other credential being logged or exposed
- `essentialConfig` being passed to client-side code or stored in public config
- Missing sanitization in new endpoints in `svg-generator/src/worker.ts`

Report each finding with file, line number, and why it's a risk.
