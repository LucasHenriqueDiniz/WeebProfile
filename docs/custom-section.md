# The Custom section

A section of a plugin that draws an SVG of the person's own, filled with their data on every
update. GitHub, MyAnimeList and Steam have it. It is made for someone who does not know SVG:
there are ready designs to choose from, and the settings of a drawing come out of the drawing
itself, so any drawing can be adjusted without opening its code.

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
| `{{#languages $many}}`                            | A setting as the limit of a list                                                                                         |
| `var(--default-color-highlight)`                  | A color of the card's theme, in both styles                                                                              |

There is no "if": `opacity="{{max(0, percent - 99)}}"` shows something only on the largest
item. Inside a block, `total` helps a short list: `{{(i - (total - 1) / 2) * 78 + 207}}` puts any
number of items around the middle.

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

## What a card keeps

In `sectionConfigs.custom`:

- `custom_design`: the id of a design, or `own`. An id is never reused and a design is never
  taken out, because the cards that use it would fail. Improving a design improves those cards.
- `custom_svg`: the person's own drawing.
- `custom_fields`: what they set, by the setting's name.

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
parts, and a drawing with an error is a 400 with the plugin, the reason and the line. It is a
courtesy, so they see it before the card is drawn: the guarantee is the filter that runs then.

A public template hands on the drawing it shows, checked again on the way out because a row may
be older than the check, with the numbers and colors of its settings. Typed texts stay with the
author, and a choice of data stays with the caption that names it. Lists of cards and of
templates never carry a drawing.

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
