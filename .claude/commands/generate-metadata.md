---
description: Regenerate the centralized plugin metadata and i18n files. Use after adding a plugin or changing any plugin.metadata.ts (sections, options, fields).
---

```bash
pnpm --filter @weeb/weeb-plugins run generate-metadata
pnpm --filter @weeb/weeb-plugins run validate
pnpm --filter @weeb/weeb-plugins run validate-config-options
```

It writes `weeb-plugins/src/plugins/metadata.ts` and `weeb-dashboard/messages/plugins/{plugin}/{en,pt,es}.json`. New keys land in `pt.json` and `es.json` with the English text: translate them. `validate-config-options` fails on an option no component reads, and CI runs it too.

Done when both validators pass and the diff holds only the metadata you changed, with no English left in the new `pt`/`es` keys.
