# What VS Code allows

A pane is not a web page. We hand VS Code a tree of a few elements, and it decides how they are drawn. This page lists what it decides, what that means for a design, and what the kit does about it.

Read from the Claude Code extension for VS Code, version 2.1.357, on 24 December 2026, and from the plugin API of the same version. Most of it is not promised anywhere and can change: after a large update, open `/groot-kit` and look.

## The limits

| Limit | Value | What to do |
| --- | --- | --- |
| Pictures (`Svg`) in one tree | 250 | **The first one we would reach.** A row takes about three, so a pane holds some 70 open rows. Fold long lists |
| Characters in one tree, SVG source included | 262,144 | Keep a drawing short; do not repeat the same long path |
| Elements in one pane | 10,000 | Far away: Groot with 60 tasks has about 830 |
| Boxes inside Boxes | 32 | Far away: Groot has 12 |
| Source of one drawing | 131,072 characters | |
| Width or height of a drawing | 4,096 px | |
| Redraws | 10 a second | Never move something by drawing again. Motion belongs in the drawing's own CSS |
| Height above the message box | 12 to 14 lines, then it scrolls | Show one line there, and let the user unfold it |

Over a limit, VS Code cuts the tree and leaves a note. `LIMITS`, `weigh(tree)` and `overBudget(weight)` in `kit/limits.ts` hold these numbers, and tests keep the kit's demo and Groot within them.

## Size and space

- **A Box is measured in letters and lines, a drawing in pixels.** Widths are in letters (`ch`) and heights in lines (1.4 times the text size) of the *chat* font, not the editor's font.
- **A pane is never told how many pixels a letter has.** The kit assumes 8.19 by 18.19, the default chat font at 13 px (`UNIT`). With another chat font or size, Boxes grow and drawings do not. The pane still works, but it no longer fills its width exactly.
- **A drawing never grows past its room.** VS Code shrinks it, words included. So draw to the width you have: `paneWidth(e.props.bodyColumns)`.
- **A row of Boxes wraps by default.** Say `flexWrap="nowrap"` when it must not. `kit.line` does.
- **Corners are rounded for you.** Any Box with a ground or an edge gets round corners in the new look. For square blocks the kit cuts them from a larger Box (`block`).

## Colour

- **Use hex.** VS Code also takes `rgb()`, terminal names and its own theme names. Anything else is dropped without a word.
- **The theme does not reach our colours.** A look has fixed colours, so it stays the same when the user changes theme. That is why `sheet` paints its own ground.
- **Links are VS Code's colour, always.** They follow the user's theme, not the look. Use Paper only with a light theme, and the others with a dark one.
- **The pane's own ground is set once, when it opens.** After a change of look, open the pane again.

## Drawings

- **A drawing is an image.** Nothing in it can be pressed or hovered, and it has no tooltip, script, web font or outside picture. What is pressed must be a Button or a link beside it.
- **Its words are not text.** They cannot be selected or searched, and a screen reader hears only `alt`. Every drawing says in `alt` what it shows.
- **Only installed fonts work.** `FONT` is a list that ends in a plain monospace font.
- **A Box cannot change its size slowly.** Its height jumps, and the drawings in it slide the last few pixels (`reveal`).
- **It moves only while it is in view.** VS Code (2.1.358) paints a moving drawing up to about 30 times a second, whether it glides or jumps, within a fifth of the time for each plugin. If drawings are slow to paint, it holds them still for a while, up to minutes. Keep moving drawings small and few, and make the first frame readable.

## What is pressed

- **A Button belongs to VS Code:** its text size, weight, colour and hover. We choose the label and the Box around it. On its own it is at least 22 px high; in a Box with a height it is compact, which is how `kit.button` draws it.
- **A Button in a Box hears a press on about 15 px of its height, however tall the Box.** So the kit's buttons stay 17 px high, and their rows stand at least 24 px apart. What is made of links (`arrow`, `refresh`, `toggle`) is pressed in the full 24 px (`PART.press`).
- **There is no hover of our own.** The plugin API has a `hover` for a Box and `position: "absolute"`, and the desktop app draws them. VS Code drops both without a word, but it does obey `display: "none"`: what waits for a hover there is never seen. The kit's rows only change colour on hover, which is safe to lose.
- **So there are no tooltips, popovers or modals.** Put the words in the row, and let a press open the rest in place (`menu`, `reveal`).
- **A drawing can hear a press after all, by links that lie over it** (`pressable`, used by `kit.family`). The drawing stands in a Box without width, and links of blanks begin at the same place. VS Code paints a drawing on a canvas and raises its Box, so the links need one too: a clear drawing of 1 px, first among them. Without it every press is lost. We know which link was pressed, not which pixel: links are 20 px wide, and `familyAt` works out who stands there at that moment. VS Code can underline links, blanks too (its setting Underline Links): only the middle 8 px of each is let through, so that no lines run over the drawing.
- **VS Code underlines a link under the mouse and after a press, blanks too**, in its own blue. The line stands about 16 px down a link of 18. So a press area made of links shows at most the middle 12 px of each, and a taller one is several links, one over the other (`cell`).
- **A link must be `https`.** The kit uses links as wide press areas, through `onLinkPress`. The `href` you give the kit is a real address, so choose a harmless one.
- **An icon link has no name for a screen reader.** Put the words beside it. This is a gap that we cannot close from a plugin.

## Fields, selects and code

Read from version 2.1.358. VS Code draws these itself, so they look like VS Code and not like the kit.

- **They have the theme's colours, font and round corners.** A look does not reach them. On a dark look in a light theme they are light boxes that still read well, as their ground is their own.
- **A `label` is drawn in the theme's colour** on our ground, where it may not be readable. So `kit.field` and `kit.select` draw the name themselves. A screen reader then hears the `placeholder` as the field's name, which is why the kit always gives one. A select has no placeholder: it is called "Plugin choice", and the name before it is what tells.
- **A field keeps what is typed when the pane is drawn again,** until `value` itself changes. So write to state as often as you like, but not more than 10 times a second.
- **With `rows` from 2, Shift and Enter begins a new line;** Enter alone sends.
- **A select needs at least one option and takes 500 at most.** Without any it is refused; the kit writes a line of words in its place.
- **Code is coloured by `language`, or by the end of the `path`.** `startLine` and `wrap` are ignored: there are no line numbers, and long lines go on in the next one.
- **A diff** (`format: "diff"`) has its lines coloured.

## What is not there

- `Client`, `Raster` and `Shader` do not exist in VS Code: no canvas, no code of ours in the pane, no pointer position.
- The terminal has no `Svg`, so the kit does not draw there: answer `next(e)`.
- MP3 plays on a Mac. For cloud, Linux or Windows sessions, sounds must be PCM WAV of at most 1 MiB.
