---
description: Regenerate the plugin section preview SVGs. Use after a visual change to a plugin component or after adding a section.
---

The script renders through a local generator and expects it on port 3001, but `wrangler dev` defaults to 8787. Start it in the background with the port set:

```bash
pnpm --filter @weeb/svg-generator dev --port 3001
```

Then:

```bash
pnpm generate-previews           # only the previews that do not exist yet
pnpm generate-previews --force   # redraws all of them, needed after a visual change
```

To redraw a few, delete those SVGs and run it without `--force`.

It writes `weeb-plugins/src/plugins/{plugin}/previews/{style}/{section}.svg`, copies them to `weeb-dashboard/public/previews/` and rewrites `weeb-dashboard/lib/config/section-previews.ts`. After adding a section or plugin, also run `pnpm generate-plugins-doc`, which rebuilds the gallery in `docs/plugins.md`.

Open the changed SVGs before calling it done: a height mistake shows up there as cut or blank space. Stop the generator you started.
