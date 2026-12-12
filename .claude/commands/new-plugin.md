---
description: Create a new WeebProfile plugin, from scaffold to passing tests. Use when asked to add a platform or data source as a card.
argument-hint: <snake_case_name>
---

Create the plugin `$ARGUMENTS`. Without a name, derive one from the platform asked for (lowercase snake_case). The name is the plugin's key in D1 and in every saved card, so renaming it later is a data migration.

Read `docs/agents/new-plugin.md` first: it has the scaffold command, what each file needs, and the files outside the plugin folder that a new plugin touches. `steam` is the reference plugin.

**Security rule:** API keys and tokens go in `essentialConfigKeys` (stored encrypted in D1, `plugin_secrets`), never in `requiredFields`, which is saved in the public card config.

Done when `audit:heights` is exact for every section, the previews exist, and `pnpm check` passes.
