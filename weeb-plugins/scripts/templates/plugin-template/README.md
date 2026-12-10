# Plugin template

The files `pnpm create-plugin` copies into `src/plugins/<name>/`. This README stays here; it is not copied.

## Usage

```bash
pnpm --filter @weeb/weeb-plugins create-plugin <name>
```

`<name>` is lowercase snake_case starting with a letter (`spotify`, `github_repo`), the rule in `src/plugins/shared/plugin-name.ts`. The name is the plugin's key in D1 (`plugin_secrets.plugin`), in every saved `plugins_config` and in `weeb-dashboard/messages/plugins/`, so it cannot be renamed later without a data migration. The script refuses any other shape, and `plugin-name.test.ts` fails if a registered plugin breaks it.

The script:

- copies the files below with the placeholders replaced
- imports and registers `<camel>Plugin` in `src/plugins/manager.ts` and exports it from `src/plugins/index.ts`
- runs `pnpm generate-metadata`, which writes `metadata.ts` and the i18n files in `weeb-dashboard/messages/plugins/<name>/`

## Placeholders

| Placeholder  | Becomes, for `github_repo` | Used for                                                        |
| ------------ | -------------------------- | --------------------------------------------------------------- |
| `__NAME__`   | `github_repo`              | the `name` string and the root `<section id>`                   |
| `__CAMEL__`  | `githubRepo`               | exported values: `githubRepoPlugin`, `githubRepoPluginMetadata` |
| `__PASCAL__` | `GithubRepo`               | types and components: `GithubRepoConfig`, `RenderGithubRepo`    |
| `__TITLE__`  | `Github Repo`              | comments and the placeholder `displayName`                      |

## Files

```
index.tsx                     # the Plugin object: fetchData, render, calculateHeight
types.ts                      # config and data types
plugin.metadata.ts            # sections, config options, essential keys
services/fetchData.ts         # real fetch; returns the mock when dev is true
services/mock-data.ts         # static mock for dev and previews
components/Render__PASCAL__.tsx  # root component, receives { config, data, style, size }
```

## After scaffolding

- Implement `fetchData`, the components and `calculateHeight`. The generator has no browser, so `calculateHeight` is the SVG height; measure it with `pnpm --filter @weeb/svg-generator audit:heights -- --plugin=<name> --variants --engine=all`. Until the sections are real, `calculate-height.test.ts` fails for the new plugin.
- Translate `pt.json` and `es.json` in `weeb-dashboard/messages/plugins/<name>/`; `generate-metadata` fills them with the English text.
- Run `pnpm generate-metadata` again after every change to `plugin.metadata.ts`, then `pnpm --filter @weeb/weeb-plugins validate`.
