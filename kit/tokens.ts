// Fonts and sizes. Drawings count in CSS pixels; Boxes count in cells of the editor, so UNIT turns one into the other.

// The code editor's font, then VS Code's own fallbacks. Every letter is as wide as the next: ADVANCE of its size.
export const FONT = "'JetBrains Mono',Menlo,Monaco,'Courier New',monospace";
export const ADVANCE = 0.602;
// Four sizes of ours: `head` for the strip's headline, `title` for names, `small` for everything else, and `figure` for the one number of the strip. `link` is what VS Code draws a code link at.
export const SIZE = { head: 14, title: 11, small: 10.5, link: 11.7, figure: 22 } as const;
export const BOLD = 'font-weight="600"';
// Added to a text's size for the step to its next line.
export const LEADING = 4;

// One cell of a VS Code pane, in pixels. A Box is measured in letters of the CHAT font (`ch`, and lines of 1.4), a drawing in pixels, and
// a pane is never told how wide its letters are: these are the figures of VS Code's own chat font at 13px. VS Code cuts a size down to a 64th of a pixel; `hair` keeps rows of blocks from drifting.
export const UNIT = { column: 8.1875, row: 18.1875, hair: 0.008 } as const;
export const columns = (px: number) => (px + UNIT.hair) / UNIT.column;
export const rows = (px: number) => (px + UNIT.hair) / UNIT.row;

// Space between things, in cells, as a Box's `gap` and `padding` take it.
export const SPACE = {
  setting: 0.3, // a setting and its buttons
  part: 0.4, // the parts of an open row
  button: 0.5, // buttons beside each other, and the lines of a row
  list: 0.6, // rows of a section
  inline: 0.7, // sections above the message box
  section: 0.9, // sections in the panel
  icon: 1, // icons beside each other
  sheetX: 1.5,
  sheetY: 0.6,
} as const;

// Fixed sizes, in pixels.
export const PART = {
  control: 17, // the height of a button; VS Code hears a press on some 15 of them, however tall its Box is
  press: 24, // the height in which an arrow, the refresh icon and a switch hear a press, and the least from one row of buttons to the next
  button: 44, // the narrowest button
  icon: 24, // the width of an icon that can be pressed
  switchWide: 32,
  switchTall: 16,
  knob: 10,
  gutter: 20, // the column of marks before a row
  indent: 14, // the bent line under a setting or a name
  cardSplit: 330, // from this width the card has two halves
  narrow: 150, // the panel is never drawn narrower
} as const;

// How wide a pane may draw. Docked, the sheet takes its padding and border; above the message box there is none.
export function paneWidth(bodyColumns: number, isInline = false): number {
  return Math.max(PART.narrow, Math.floor(bodyColumns * 8.15) - (isInline ? 0 : 25));
}
