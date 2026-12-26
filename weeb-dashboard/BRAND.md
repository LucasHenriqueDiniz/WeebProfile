# WeebProfile's look

One look for the public site and the signed-in pages: an album of stickers on a desk. The cards (`weeb-plugins`) have their own look and are not covered here.

The classes are in `components/landing/sticker.ts`, the colours in `src/globals.css` (as tokens, light and dark) and the fonts in `public/fonts`. Use those before writing a new class.

## Colour

| Colour                | Means                                                                      | Never for       |
| --------------------- | -------------------------------------------------------------------------- | --------------- |
| Pink (`primary`)      | Create and save: one per screen                                            | Decoration      |
| Cyan (`cyan-400`)     | On the card, chosen, copy                                                  | The main action |
| Amber (`amber-400`)   | Something is missing before saving                                         | Errors          |
| Red (`destructive`)   | An error, and deleting                                                     | Notices         |
| The category's pastel | Which kind of plugin it is: `CATEGORY_STYLE[category]` (`sticker`, `page`) | States          |

- Outlines are ink (`border-2 border-foreground`), and what can be picked up has an edge underneath (`shadow-ledge*`). No glow, no gradient, no blur.
- Links are `text-link`. Pink text on a light page does not reach 4.5:1.
- A card is always shown on `bg-paper`, which is GitHub's own page colour in each theme.
- Colour never says something alone: a missing field also has its text, a chosen section its tick.

## Type

- `font-display` (Dela Gothic One): titles only, from 28px.
- `font-body` (M PLUS Rounded 1c, 500, 700 and 800): everything else. Headings inside a page are 800.
- `font-mono`: code and counts. `font-logo`: the name in the logo.
- Nothing under 13px. Body text is 15 to 17px; a field is 16px on a phone, or iOS zooms in.

## Shape and size

- Radius: 24 for a page of the album, 20 for a card, 16 for a button, 12 for a tile.
- Everything that is tapped has 44px, except the handles of the outline in the three-column editor.
- Titles are on the left. One thing per screen may tilt: the logo.
- A card inside a card is a sign that one of the outlines should go.
- In a list the buttons repeat, so they are plain. A solid colour is for the one action of a page.

## Movement

- 150ms for a press, 300ms at most for something that arrives. Only `transform` and `opacity`.
- All of it stops with `prefers-reduced-motion` (`src/globals.css`).
- What moves by itself for more than 5 seconds has a button to pause it: the film of the home, the wall of the sign-in page.

## Waiting

- One loading screen for the whole site (`components/loading/PageLoader`), in the shape of the page that is coming. No page has one of its own.
- The page before stays until the next one is ready. A page that takes under 200ms has no loading screen, and what is under the bar comes in softly; one that shows it keeps it for 450ms, so it is a step and not a blink.
- The bar on top is the same height and in the same place on the site and on the panel. It does not move.
- From 8 seconds on it says so and offers to try again. A page that did not arrive says that too, and never loads for ever.
- A page that changes its frame changes its shape in `components/loading/PageShape`.

## Signing in

- The wall of cards (`components/auth/CardWall`) shows what the plugins draw, one card landing at a time. It comes after the form, and stands still while someone types.
- The tabs over the form are the two ways in. GitHub is first and in ink, as on the home.
- The page says what the first step is and what coming back from GitHub or Google is. The steps between are Clerk's, and its own title says them, in our type (`lib/auth/step`).

## A link to the site

What Discord, LinkedIn and WhatsApp show is a picture of 1200x630 in `public/share`: the site's, and one for each public template with its own card. They are drawn from the site's pieces, so `node scripts/build-share-images.mjs` goes with a change to the look, to an example card or to a public template. In English, as is all that is read without running the app.

## Sora

The character is on the public pages, in the empty panel and in the logo (`public/sora`). She says one short line, never an error message: next to an error she is only there. While a card is being drawn, which takes seconds, she plays; between pages she is not needed.

## Words

Short sentences that say what the button does. Every text is in the three files of `public/locales`.
