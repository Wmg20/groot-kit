import { ADVANCE, BOLD, FONT, LEADING, SIZE } from "./tokens";
import type { Look } from "./looks";

// Drawing. VS Code fixes a pane's own text at 13px, so words are drawn as SVG at the sizes of tokens.ts. All pure strings.

export function measure(s: string, size: number): number {
  return [...s].length * size * ADVANCE;
}

// One line, cut with … where it does not fit.
export function clip(s: string, px: number, size: number): string {
  if (measure(s, size) <= px) return s;
  const kept = [...s];
  while (kept.length > 0 && measure(`${kept.join("").trimEnd()}…`, size) > px) kept.pop();
  return `${kept.join("").trimEnd()}…`;
}

// Breaks a sentence into lines that fit; past `most` lines the last one is cut.
export function wrap(s: string, px: number, size: number, most = 99): string[] {
  const out: string[] = [];
  for (const word of s.split(" ").filter(Boolean)) {
    const last = out[out.length - 1];
    if (last !== undefined && (out.length === most || measure(`${last} ${word}`, size) <= px))
      out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out.map((one) => clip(one, px, size));
}

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function text(x: number, y: number, s: string, size: number, fill: string, extra = ""): string {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
}

// The font is named only where there are words: the letters of all drawings in a pane count together, see limits.ts.
export function frame(width: number, height: number, body: string): string {
  const font = body.includes("<text") ? ` font-family="${FONT}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"${font}>${body}</svg>`;
}

// Lines of one text, stacked from y; answers the drawing and where the next text starts.
export function lines(s: string, x: number, y: number, width: number, size: number, fill: string, extra = "", most = 99) {
  const step = size + LEADING;
  const all = wrap(s, width - x, size, most);
  return {
    svg: all.map((one, i) => text(x, y + size + step * i, one, size, fill, extra)).join(""),
    y: y + step * all.length,
  };
}

// Icons, in square pixels like the bot: # is a pixel. Draw them at whole pixel sizes.
export const ICONS = {
  tick: ["....#", "...#.", "#.#..", ".#..."],
  alert: ["#", "#", "#", ".", "#"],
  comment: ["######", "#....#", "#....#", "######", ".##...", ".#...."],
  spark: [".#.", "###", ".#."],
  sun: ["#.#.#", ".###.", "#####", ".###.", "#.#.#"],
  note: [".##", ".#.", "##.", "##."],
  sleep: ["#####", "...#.", "..#..", ".#...", "#####"],
  dot: ["#"],
  warn: ["...#...", "..###..", "..#.#..", ".##.##.", ".#####.", "###.###", "#######"],
  info: ["#", ".", "#", "#", "#"],
  // Small ones, for a state's word.
  stop: ["#", "#", ".", "#"],
  pause: ["#.#", "#.#", "#.#"],
  play: ["#.", "##", "#."],
};
export type IconName = keyof typeof ICONS;

export function pixels(rows: string[], x: number, y: number, px: number, fill: string): string {
  const run = (row: string, at: number) =>
    [...row.matchAll(/#+/g)]
      .map((one) => `<rect x="${x + one.index * px}" y="${y + at * px}" width="${one[0].length * px}" height="${px}"/>`)
      .join("");
  return `<g${fill === "inherit" ? "" : ` fill="${fill}"`} shape-rendering="crispEdges">${rows.map(run).join("")}</g>`;
}

// The ring of a step that is still open.
// The same squares in fewer letters: neighbours of one colour become one shape. A pane may hold only so many letters, see limits.ts.
export function packed(svg: string): string {
  const square = '<rect x="(-?[\\d.]+)" y="(-?[\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"( fill="[^"]*")?/>';
  return svg.replace(new RegExp(`${square}(?:<rect x="-?[\\d.]+" y="-?[\\d.]+" width="[\\d.]+" height="[\\d.]+"\\5/>)*`, "g"), (run, _x, _y, _w, _h, fill = "") =>
    `<path${fill} d="${[...run.matchAll(new RegExp(square, "g"))].map(([, x, y, wide, tall]) => `M${x} ${y}h${wide}v${tall}h-${wide}z`).join("")}"/>`);
}
export function ring(x: number, y: number, ink: string): string {
  return `<rect x="${x + 0.5}" y="${y + 0.5}" width="5" height="5" fill="none" stroke="${ink}"/>`;
}

// The bent line that leads to what stands under a name.
export function bend(x: number, y: number, ink: string): string {
  return `<path d="M${x + 0.5} ${y} V${y + 6} H${x + 6}" fill="none" stroke="${ink}"/>`;
}

// The sign of something that waits for the user.
export function prompt(ink: string): string {
  return text(3, 13, ">", SIZE.title, ink, BOLD);
}

// How far something is, in quarters: four blocks that fill up.
export function stage(look: Look, full: number, ink: string, only: readonly number[] = [0, 1, 2, 3]): string {
  return only
    .map((at) => `<rect x="${2 + (at % 2) * 6}" y="${4 + (at > 1 ? 6 : 0)}" width="5" height="5" fill="${at < full ? ink : look.ink.line}"/>`)
    .join("");
}
