# Wizard

The screen that creates and edits a card: `/dashboard/new/profile`, `/dashboard/new/repository` and `/dashboard/:id/edit`. It is the only place where a card is put together; the public pages lead here (`lib/plugins/starter.ts`, `?start=steam,lastfm`).

It was drawn for 40 plugins and 250 sections: nothing lists every section unless it is asked for by a search.

## Layout (`WizardShell`)

- **Bar**: back, the card's name, what is missing (`MissingMenu`), language and theme, save. Save is always clickable: with something missing it opens the first missing field.
- **Outline** (`CardOutline`): what is on the card, in order. Clicking opens it, dragging or the arrows move it.
- **Middle**, one of:
  - `Catalog`: every plugin by category, and a search over plugins and sections.
  - `PluginCard`: one plugin, with its account (`PluginAccount`) and its sections (`SectionSticker`).
  - `SectionPanel`: the options of one section (`SectionOptionsForm`). The `custom` section has its own screen (`custom/PluginDrawing`, see `docs/custom-section.md`), and each site of Websites in Banner or Pill has the same one on top of its fields (`custom/SiteDrawing`).
  - `StyleConfiguration`: style, width, theme and the rest, for the whole card.
- **Stage** (`Stage`): the live card, always on the screen. Clicking a section on it opens its options.

From 1280px the three are columns. Below that the outline is a tab of the middle; on a phone the stage is a strip on top that can be hidden or filled, and save sits at the bottom. The repository card has one form (`RepositoryConfigPanel`, with the token in `RepositoryTokenField`) and no outline.

The stage stays mounted through all of it, so the card never restarts its animations.

## State

- `useWizardStore` (profile, persisted) and `useRepositoryWizardStore` (repository). Each holds one card at a time.
- `useUnsaved` and `lib/unsaved.ts`: what was changed and not saved, kept per card in this browser and offered (`ResumeDialog`) when that card, or a new one, is opened again.
- `useWizardUIState`: what is open in the middle.
- `useWizardController` / `useRepositoryWizardController`: loading and saving.
- `usePluginWorkspace`: the plugins on the card, required fields and what is missing. A plugin is on the card when it has a section.
- `usePluginKeys`: saving a key or token and unlocking a saved one, in both wizards.
