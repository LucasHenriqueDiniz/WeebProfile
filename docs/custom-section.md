# The Custom section

A section of a plugin that draws an SVG of the person's own, filled with their data on every
update. GitHub, MyAnimeList and Steam have it. It is made for someone who does not know SVG:
there are ready designs to choose from, and the settings of a drawing come out of the drawing
itself, so any drawing can be adjusted without opening its code. Websites draws with the same
engine, one drawing for each site.

## Writing a drawing

The drawing is an SVG with a `viewBox` and variables in double braces.

| Write                                             | What comes out                                                                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `{{followers}}`                                   | The value. In text a number gets a thousands separator (`1,234`), in an attribute it stays plain                         |
| `{{languages.1.name}}`                            | A field of an item of a list. The first is 1                                                                             |
| `{{name\|16}}`                                    | At most 16 letters, with an ellipsis                                                                                     |
| `{{stars\|star\|stars}}`                          | The first word for exactly one, the second for any other number                                                          |
| `{{i * 70 + 20}}`                                 | Math: `+ - * / %`, parentheses, `sqrt round min max`, and `width(text, size)`, the width of a text in Poppins            |
| `{{fit(20, 240, $title)}}`                        | 20, or the smaller size at which the text takes 240: a title written for `font-size`. More texts can follow, as one line |
| `{{#top 3}} … {{/top}}`                           | Repeats for the first 3 items. Inside: the item's fields, `i` (from 0), `n` (from 1) and `total`                         |
| `{{#repeat 12}} … {{/repeat}}`                    | Repeats without a list                                                                                                   |
| `{{$sky "Sky color" = #67dcee}}`, then `{{$sky}}` | A setting. `#hex` is a color, a number is a number, `@followers` is a choice of variable, anything else is a text        |
| `{{ink(color)}}`                                  | The color to write with on `color`: white where it reads (contrast of 3 or more), else nearly black                      |
| `{{#languages $many}}`                            | A setting as the limit of a list                                                                                         |
| `var(--default-color-highlight)`                  | A color of the card's theme, in both styles                                                                              |

There is no "if": `opacity="{{max(0, percent - 99)}}"` shows something only on the largest
item. Inside a block, `total` helps a short list: `{{(i - (total - 1) / 2) * 78 + 207}}` puts any
number of items around the middle.

A setting that starts as a variable (`{{$face = @icon}}`) takes three things from the person:
another variable, a `#hex` color or an uploaded picture (raster, checked by its bytes).
Anything else leaves the one the drawing declares.

A variable the account does not have draws nothing, and a `<text>` or `<tspan>` that has no data
left is not drawn at all: `{{hours_total}} h total` never comes out as "h total".

The height is `width × H / W` of the `viewBox`. A card of drawings only has exactly their
size, without the 24px safety margin of the others. Next to any other section a drawing gets
8px above and below. SVG text neither wraps nor shrinks by itself, which is what `|16` and
`fit` are for. The font is Poppins in its four weights, in terminal cards too.

Inside a README a card is an `<img>`: animations run, `:hover` and links do not. This was
measured in Chrome, Safari and Firefox.

## Where it is

| What                                                                  | Where                                                                              |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| The engine: variables, settings, filter, limits. No DOM and no `eval` | `weeb-plugins/src/plugins/shared/custom/`, imported as `@weeb/weeb-plugins/custom` |
| A plugin's variables, what it fetches for them, and its designs       | `weeb-plugins/src/plugins/<plugin>/custom/`                                        |
| `Plugin.custom` (`CustomSource`), where the two meet                  | `shared/types/plugin.ts`, `shared/custom/source.ts`                                |
| The check on save, of cards and of templates                          | `weeb-dashboard/functions/api/_shared/custom-drawings.ts`                          |
| What of a drawing a public template hands on                          | `weeb-dashboard/lib/templates/`: `template-layout.ts`, `template-for-viewer.ts`    |

The same engine runs in the generator, in the editor and in the routes that save a card.

MyAnimeList refuses the favorites page of every account that had not been read before 7/12/2026.
A drawing then gets in `favorites` and `manga_favorites` the titles the person scored highest, with
their own score (`favoritesOrBest`), unless the card also has a favorites section, which says that
they are refused.

## What a card keeps

In `sectionConfigs.custom`:

- `custom_design`: the id of a design, or `own`. An id is never reused and a design is never
  taken out, because the cards that use it would fail. Improving a design improves those cards.
- `custom_svg`: the person's own drawing.
- `custom_svg_narrow`: a second, narrower one of theirs, for phones. Read only along with `own`.
- `custom_fields`: what they set, by the setting's name.
- `custom_own_fields`: the settings of their drawing while the card shows a design. Only the
  editor reads it. The check on save treats it like `custom_fields`.

A D1 row holds 2 000 000 bytes. With drawings, the plugins' config is refused past 1 850 000
(`CARD_TOO_LARGE`), and the other columns, each at its limit, fit in the rest.

## Websites: a drawing per site

With `websites_variant` set to `banner` or `pill`, each site is a drawing. Each entry of
`websites_items` takes the same `custom_` keys. Without them it gets the first design of the style:
`window`, `shop` and `balloon` are banners, `button` and `arrow` are pills. The files are in
`plugins/websites/custom/`.

A drawing has the width of its `viewBox`, from 1 to 830. Its tile is exactly that size and the
tile's layout is `drawing`. Inside the card the drawings go side by side, 8px apart, and one
wider than the card is shrunk to it. An error says the domain of its site.

| Variable                                | What it is                                                                             |
| --------------------------------------- | -------------------------------------------------------------------------------------- |
| `title`, `description`, `domain`, `url` | What the person wrote, else what the page says                                         |
| `title_lines`, `description_lines`      | The text broken into lines (`text`): 2 of 16 letters, 3 of 24                          |
| `title_rows`, `description_rows`        | How many lines there are                                                               |
| `icon`, `image`                         | The site's icon and its picture, raster only. The picture never falls back to the icon |
| `letter`                                | The first letter of the title, only when there is no icon                              |
| `color`, `ink`                          | The page's `theme-color`, else one of eight fixed by the domain, and its `ink`         |

Only what a site's drawings read is fetched.

## A phone version

A README column on a 390px screen is 308px wide, where a wide drawing gets small. A person's
`custom_svg_narrow` is that site's tile `variants.narrow`.

A card of drawings only, in `full`, also answers `narrow`: the same card in `half`, with each own
drawing replaced by its `custom_svg_narrow` when it has one. A design with a `full` drawing of its
own already counts as narrower in `half`. With nothing narrower, `narrow` is `null`, which takes
the stored one out.

A phone version that cannot be drawn with today's settings and data, a card's or a site's, is
none (`narrow.render_failed` in the log): the phone gets what a computer does and the card is
generated all the same. When anything else fails, the card's is left out of the answer and the
stored one stays.

`mayHavePhoneVersion` (`source.ts`) says which cards get one. The generator asks it before
fetching what only the narrower drawing reads, and the editor before offering one.

The README text that picks between the two (`<picture>`, `max-width: 1011px`) is written by the
dashboard.

## What a file carries

A tile of a drawing, and a card made only of drawings, are a plain SVG
(`svg-generator/src/generator/drawing-file.ts`): no `foreignObject` and none of the card's
stylesheet. It carries the drawings, the Poppins faces of the weights their texts use
(`font-weights.ts`) and, only when a drawing reads a theme color or `currentColor`, the theme's
variables, with the same switch for dark pages as the card.

A card stays a card with the terminal style, `customCss`, `animations`, a plugin that failed or
any section that is not a drawing. Stacked drawings are each cut at their own box.

## Helpers for the editor

`shared/custom/edit.ts`, exported like the rest of the engine. Text in, text out.

- `setFieldValue(text, name, value)` rewrites the value of the first declaration of `$name`.
  Name, label and spacing stay. A text field stays a text field when the value looks like a
  number, a color or `@name`: an invisible mark (U+2060) goes before it and is never drawn.
- `bakeFields(text, fields)` writes the settings into the drawing. What does not fit its field
  is left out. The result draws like the drawing with `fields` apart. The one exception: a
  choice of data the account does not have draws nothing, instead of the declared one.
- `pictureFields(text, fields)` are the settings `bakeFields` leaves apart: uploaded pictures,
  too long to be written in the text.
- `findDrawing(answer)` takes the drawing out of what an AI answered, or gives `null`.
- `drawingTags(text)` says where each `{{ }}` is and whether it is a value, a block or a field.

A text setting is one line, without braces and at most 200 letters, typed or baked.

## The person's values in the editor

The editor draws with sample data. For drawings it draws with the person's own values.

- `POST /api/drawing-values` with `{ plugin, config }`, signed in only. `config` is at most
  50 000 characters and needs no drawing. A body is not read past 200 000 bytes. It answers
  `{ values }`; 400 with `code` and `missing`; 502 with the plugin's message; 429 with
  `Retry-After`.
- An account has 20 calls in 10 minutes, counted in `preview_hits` under a hash of the id. The
  daily prune deletes the rows.
- The id comes from the session, never from the body. The generator (`POST /drawing-values`)
  reads the secrets by that id and fetches everything a drawing can write (`EVERYTHING`).
- The answer is what `custom.values` gives. It never holds a secret, a token or the id, and
  secrets are taken out of a plugin's message. Nothing is stored.
- `stores/drawing-values-store.ts` keeps them in memory. It asks once per plugin and account:
  the required fields, `favorite_languages_ignore_languages`, `repositories_use_private` and
  when each key was saved. A new account is asked for 800 ms after the last key.
- The preview gets them as `previewValues` in the plugin's config: `customDrawing` draws with
  them instead of `values(config, data)`. The generator always sets it to `undefined`.

The demonstration answers the route with the sample's values and draws the drawing itself.

The sites of Websites, in `banner` and `pill`, come by the same route:

- `POST /api/drawing-values` with `plugin: "websites"`. The config is `websites_items`, each
  with `url`, `image_source` and `image`, an address. An uploaded picture is a 400: the browser
  has it. The calls count in the same 20 as the others.
- The generator asks `customItems` for everything a drawing can write, for at most 12 sites,
  and answers `{ values }` by address: `title`, `description`, `icon`, `image`, `color`. A
  site that does not answer gives its domain. No screenshot is taken: `screenshot` reads as
  `auto`.
- `stores/site-pages-store.ts` keeps the answers in memory, by address and picture source. It
  asks in one request for the unknown ones, 1 s after the last change. A failed request is
  asked again only by `loadSitePages(items, { again: true })`.
- The preview gets them as `previewSites`. With an address written, `drawSites` draws the
  person's sites: typed, else the page's, else the domain, under the card's switches. The
  generator always sets it to `undefined`.
- The demonstration invents a page for each address and draws the sites with the plugin's
  functions.

## The panel

The screen of a drawing in the editor, in `weeb-dashboard/components/wizard/custom/`.

- `CustomPanel` and what is under it know no plugin and no card and read no store: everything
  comes by props. `PluginDrawing` uses it for the section Custom, `SiteDrawing` for a site.
- From the top: whose data, the gallery, the settings, the request for an AI, the code and the
  phone version.
- One press puts a design on the card. What was set in another one is remembered (`drafts.ts`)
  while the page is open and the card holds the same. The settings of the person's drawing go to
  `custom_own_fields` and come back with it, so a card saved with a design on it does not lose
  them. Their text is not rewritten.
- A pasted answer or an edited code is checked (`checkDrawing` and `drawCustom` with today's
  values) before it is stored. With a mistake the card keeps the last drawing that worked, and
  the text stays on the screen, also after the panel is left.
- A design's code can only be read. A copy of it, with its settings written in, is the person's
  drawing. A pasted answer and a copy can be undone once.
- Pictures of drawings are `<img>`, standing still, with the font and the theme inside
  (`lib/custom/drawing-image.ts`). A drawing never goes into the page itself.
- `lib/custom/ai-request.ts` and `site-request.ts` write what is copied for the AI.
- A setting's name in a design of the gallery is `wizard.custom.designs.<design>.<setting>`, and a
  variable's is `wizard.custom.names.<variable>`. A text setting that only says the name of the
  variable shown goes along when another one is chosen.

### Colors and pictures of a setting

A setting that starts as a variable holding a color or a picture (`{{$color "Color" = @color}}`,
`{{$face "Face" = @avatar}}`) takes one of the person's, and a button brings the variable back.

- A color is stored as hex. A picture is an upload, at most 640px (256px for `icon` and `avatar`)
  and `MAX_ITEM_IMAGE_BYTES`; no address.
- They are the card's and not the design's: the next drawing gets what the one left had for the
  same variable.
- A picture never goes into the text. It stays in `custom_fields` (`pictureFields`).
- A color stays in `custom_fields` too, until the code is edited or a design is copied: both write
  the settings into the text.

### The phone version in the panel

For the person's own drawing, when it is wider than 320px and is a site's or on a card that may
have one. It shows what a phone shows, copies the request for a narrower one (`phoneRequest`, with
each embedded picture by a short name) and takes the answer through the same checks. Settings
written into `custom_svg` are written into `custom_svg_narrow` too. Another own drawing takes it
out. When a setting does not fit it the panel says so, and the card is drawn without it.

### The panel of a site

With Banner or Pill, each site with an address has its drawing on top of its fields, and a button
that opens the panel: the designs of the card's style first, then the other's. It reads and writes
the `custom_` keys of that item only. While the page is read the drawing shows what is known.

## A drawing is a stranger's code

A public template hands its author's drawing to whoever uses it, so a drawing is treated as
hostile **every time it is drawn**, not only when it is saved.

- **A list of what may pass, never of what may not.** Elements, attributes and CSS properties
  that are not on the list are dropped. No script, no `foreignObject`, no `on*`, no link, no
  address outside the file (an image is a raster `data:` URI), no `@import`, no XML entity, no
  comment.
- **Filled first, filtered after.** A value, like a repository's name or a bio, never writes
  markup.
- **It stays in its box.** Ids, classes and keyframes get the section's prefix, its CSS only
  selects what is inside it, the root is locked in place, and the box around it cuts what a
  filter paints and isolates what a blend mode mixes. Two drawings in a card do not mix.
- **Limits** (`limits.ts`): characters, repeats counting blocks inside blocks, elements, shapes
  to paint counting every `use` as a copy, and height. Past any of them the drawing is refused,
  never cut in the middle.
- **No secret is a variable.** `values` receives the public config and the fetched data, never
  `essentialConfig`.

A drawing that cannot be read is an error of its plugin: the generation fails with the reason
and the line, and the stored card stays as it was.

`checkDrawing` is the same filter for a text that still has its variables. The four routes that
save a card or a template run it: what is stored is what the person wrote minus the dangerous
parts, and a drawing with an error is a 400 with the plugin, the reason and the line. Repeats
are counted with the settings it is saved with: a year's `days`, `weeks` and `months` whole, any
other list as 10 items, or its limit when lower. It is a courtesy, so they see it before the card
is drawn: the guarantee is the filter that runs then.

A public template hands on the drawing it shows, checked again on the way out because a row may
be older than the check, with the numbers and colors of its settings. Typed texts stay with the
author, and a choice of data stays with the caption that names it. What is written in the
drawing goes with it, the settings that a copy of a design writes there included. Lists of cards
and of templates never carry a drawing: D1 itself leaves the options out of a long config
(`_shared/listed-config.ts`).

The prefix is `c_<plugin>`, with no dash. A browser reads a dash in the id of a SMIL time as a
minus, so `begin="c-x-a.end"` never starts.

## Adding it to another plugin

1. `plugins/<plugin>/custom/variables.ts`: `values(config, data)` with short names in English,
   `items` with the fields of each list, and `fetchConfig(config, use)`, which turns on the
   sections the used variables come from. Only what the plugin already fetches, and `undefined`
   for what is not there.
2. A file per design, 415 wide (`half`), and 830 when the full card has a drawing of its own
   (`full`).
3. In the plugin: `custom: <plugin>Custom`, `withCustomData(config, …)` in `fetchData`,
   `CustomSection` in the render switch and `customDrawing(…).sectionHeight` in
   `calculateHeight()`.
4. The section `custom` in `plugin.metadata.ts`, with the ids of the designs.
5. The tests of the three plugins that have it are the model: every variable against the sample
   data and against nothing, no variable missing in a design, no secret in a value.

A variable's name is kept in people's drawings: once published, it is never renamed.
