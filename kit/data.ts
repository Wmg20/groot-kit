import type { Said } from "./components";
import { clip, ICONS, lines, measure, pixels, text } from "./draw";
import type { Look } from "./looks";
import { BOLD, SIZE } from "./tokens";

// Figures and lists of facts, each as one drawing: pictures are what a pane runs out of first, see limits.ts. Each answers how tall it
// is, and in `alt` all that it shows, as a drawing's words cannot be read by a screen reader.
export type DrawnData = { tall: number; svg: string; alt: string };

// A cell is words, or a state with its colour and its shape.
export type Cell = string | Said;
export type TableProps = {
  // `isNumber` sets a column to the right, so that its figures can be compared.
  columns: readonly { label: string; isNumber?: boolean }[];
  rows: readonly (readonly Cell[])[];
  // What is said where there are no rows.
  empty?: string;
};
export type Pair = readonly [name: string, value: Cell];
// One number that counts. `note` says what it means, such as how it changed.
export type Stat = { label: string; value: string; note?: Cell };
export type ChartProps = {
  label: string;
  // In order of time. `null` is a time without a figure: the line has a gap there.
  points: readonly { at: string; value: number | null }[];
  // How a figure is written, such as "120 ms".
  say?: (value: number) => string;
  // A line across the chart to compare with.
  limit?: { label: string; value: number };
};

const LINE = 20;
const GAP = 12;
const wordOf = (cell: Cell | undefined) => (cell === undefined ? "" : typeof cell === "string" ? cell : cell.word);
const artOf = (cell: Cell | undefined) => (typeof cell === "object" && cell.mark ? ICONS[cell.mark] : undefined);
const markWide = (cell: Cell | undefined) => { const art = artOf(cell); return art ? art[0]!.length * 1.5 + 5 : 0; };
const wideOf = (cell: Cell | undefined) => Math.ceil(measure(wordOf(cell), SIZE.small) + markWide(cell));

// A cell's words from `x`, or up to it. `y` is the foot of its letters.
function put(look: Look, cell: Cell | undefined, x: number, y: number, room: number, fill: string, isRight = false): string {
  const own = markWide(cell);
  const said = clip(wordOf(cell), room - own, SIZE.small);
  const color = typeof cell === "object" ? look.ink[cell.ink] : fill;
  const start = isRight ? x - measure(said, SIZE.small) - own : x;
  const art = artOf(cell);
  return (art ? pixels(art, start, y - 1 - art.length * 1.5, 1.5, color) : "") + text(start + own, y, said, SIZE.small, color);
}

// How wide each column is: as wide as what it holds; where that is too much, the widest give way first.
export function share(wanted: readonly number[], room: number): number[] {
  const all = [...wanted];
  let over = all.reduce((sum, one) => sum + one, 0) - room;
  while (over > 0.5) {
    const most = Math.max(...all);
    const widest = all.flatMap((one, at) => (one === most ? [at] : []));
    const next = Math.max(0, ...all.filter((one) => one < most));
    const cut = Math.min(over / widest.length, most - next);
    for (const at of widest) all[at]! -= cut;
    over -= cut * widest.length;
  }
  return all;
}

export function tableOf(look: Look, room: number, { columns, rows, empty = "Nothing here yet" }: TableProps): DrawnData {
  const { ink } = look;
  const alt = rows.length === 0 ? `${columns.map((one) => one.label).join(", ")}. ${empty}` : rows.map((row) => columns.map((one, at) => `${one.label}: ${wordOf(row[at]) || "none"}`).join(", ")).join(". ");
  const free = room - GAP * (columns.length - 1);
  // Too narrow for columns: each row is a list of its own.
  if (rows.length > 0 && free / Math.max(1, columns.length) < 44) {
    let [svg, y] = ["", 0];
    for (const row of rows) {
      const one = pairsOf(look, room, columns.map(({ label }, at) => [label, row[at] ?? ""] as const));
      svg += `<g transform="translate(0 ${y})">${one.svg}</g><rect y="${y + one.tall + 1}" width="${room}" height="1" fill="${ink.line}"/>`;
      y += one.tall + 8;
    }
    return { tall: y, svg, alt };
  }
  const wide = share(columns.map((one, at) => Math.max(measure(one.label, SIZE.small), ...rows.map((row) => wideOf(row[at]))) + 1), free);
  // What is left over goes to the first column, where the names are.
  const left = Math.max(0, free - wide.reduce((sum, one) => sum + one, 0));
  if (wide.length > 0) wide[0]! += left;
  const starts = wide.map((_, at) => wide.slice(0, at).reduce((sum, one) => sum + one + GAP, 0));
  const draw = (row: readonly Cell[], y: number, fill: (at: number) => string) =>
    columns.map((one, at) => put(look, row[at], one.isNumber ? starts[at]! + wide[at]! : starts[at]!, y, wide[at]!, fill(at), one.isNumber)).join("");
  const rule = (y: number, color: string) => `<rect y="${y}" width="${room}" height="1" fill="${color}"/>`;
  const head = draw(columns.map((one) => one.label), 12, () => ink.mute) + rule(18, ink.ring);
  const body = rows.map((row, n) => draw(row, LINE * (n + 1) + 13, (at) => (at === 0 ? ink.strong : ink.text)) + (n < rows.length - 1 ? rule(LINE * (n + 2) - 1, ink.line) : ""));
  const none = rows.length === 0 ? text(0, LINE + 13, clip(empty, room, SIZE.small), SIZE.small, ink.mute) : "";
  return { tall: LINE * (Math.max(1, rows.length) + 1), svg: head + body.join("") + none, alt };
}

// Names with what each is, in two columns. A long value goes on in the next line; nothing is cut that could be read.
export function pairsOf(look: Look, room: number, all: readonly Pair[]): DrawnData {
  const { ink } = look;
  const name = Math.min(Math.round(room * 0.42), Math.ceil(Math.max(0, ...all.map(([one]) => measure(one, SIZE.small)))));
  const start = name + GAP;
  let [svg, y] = ["", 0];
  for (const [label, value] of all) {
    svg += text(0, y + 12, clip(label, name, SIZE.small), SIZE.small, ink.mute);
    if (typeof value === "object") { svg += put(look, value, start, y + 12, room - start, ink.text); y += 18; continue; }
    const said = lines(value || "None", start, y + 1.5, room, SIZE.small, value ? ink.text : ink.mute);
    svg += said.svg;
    y = Math.max(y + 18, said.y + 2);
  }
  return { tall: Math.max(18, y), svg, alt: all.map(([label, value]) => `${label}: ${wordOf(value) || "None"}`).join(". ") };
}

// Numbers side by side, each in a flat tile. A number is never cut while a smaller size still shows it whole.
export function statsOf(look: Look, room: number, all: readonly Stat[]): DrawnData {
  const { ink } = look;
  const [gap, pad, least] = [8, 10, 108];
  const across = Math.max(1, Math.min(all.length, Math.floor((room + gap) / (least + gap))));
  const wide = Math.floor((room - gap * (across - 1)) / across);
  const inner = wide - 2 * pad;
  const tall = all.some((one) => one.note) ? 68 : 52;
  const svg = all.map((one, n) => {
    const [x, y] = [(n % across) * (wide + gap), Math.floor(n / across) * (tall + gap)];
    const size = [SIZE.figure, SIZE.head, SIZE.small].find((px) => measure(one.value, px) <= inner) ?? SIZE.small;
    return (
      `<rect x="${x + 0.5}" y="${y + 0.5}" width="${wide - 1}" height="${tall - 1}" fill="none" stroke="${ink.line}"/>` +
      text(x + pad, y + 17, clip(one.label, inner, SIZE.small), SIZE.small, ink.mute) +
      text(x + pad, y + 41, clip(one.value, inner, size), size, ink.strong, BOLD) +
      (one.note ? put(look, one.note, x + pad, y + 58, inner, ink.text) : "")
    );
  });
  const down = Math.ceil(all.length / across);
  return { tall: Math.max(1, down * (tall + gap) - gap), svg: svg.join(""), alt: all.map((one) => `${one.label}: ${one.value}${one.note ? `, ${wordOf(one.note)}` : ""}`).join(". ") };
}

// One figure over time. The newest stands in words at the top right. The scale begins at nought, unless a figure lies below it, so that
// a small change does not look like a large one. A drawing hears no mouse, so what must be read exactly goes into a `table` beside it.
export function chartOf(look: Look, room: number, { label, points, say = (value) => String(Math.round(value * 100) / 100), limit }: ChartProps): DrawnData {
  const { ink } = look;
  const good = points.map((one) => (one.value !== null && Number.isFinite(one.value) ? one.value : null));
  const known = good.filter((one) => one !== null);
  const now = known.at(-1);
  const isOld = now !== undefined && good.at(-1) === null;
  const latest = now === undefined ? "No figures yet" : `${isOld ? "Last" : "Now"} ${say(now)}`;
  const top = text(0, 12, clip(label, room - measure(latest, SIZE.small) - 10, SIZE.small), SIZE.small, ink.strong, BOLD) + text(room, 12, latest, SIZE.small, now === undefined ? ink.mute : ink.text, 'text-anchor="end"');
  if (now === undefined) return { tall: 18, svg: top, alt: `${label}: no figures yet` };
  const all = limit ? [...known, limit.value] : known;
  const [low, high] = [Math.min(0, ...all), Math.max(0, ...all)];
  const span = high - low || 1;
  const axis = Math.max(measure(say(low), SIZE.small), measure(say(low + span), SIZE.small)) + 8;
  const [left, right, head, foot] = [axis, room - 6, 28, 100];
  const x = (at: number) => (points.length === 1 ? right : left + ((right - left) * at) / (points.length - 1));
  const y = (value: number) => foot - ((foot - head) * (value - low)) / span;
  const round = (value: number) => Math.round(value * 10) / 10;
  const grid = [low, low + span].map((value) => `<rect x="${left}" y="${round(y(value))}" width="${right - left}" height="1" fill="${ink.line}"/>` + text(axis - 8, round(y(value)) + 4, say(value), SIZE.small, ink.mute, 'text-anchor="end"')).join("");
  // Each run without a gap is a line of its own; a figure that stands alone between two gaps is a dot.
  const runs = good.reduce<[number, number][][]>((made, value, at) => {
    if (value === null) return [...made, []];
    made.at(-1)!.push([round(x(at)), round(y(value))]);
    return made;
  }, [[]]).filter((one) => one.length > 0);
  const drawn = runs.map((run) => (run.length === 1 ? `<rect x="${run[0]![0] - 2}" y="${run[0]![1] - 2}" width="4" height="4" fill="${ink.fresh}"/>` : `<polyline points="${run.map((one) => one.join(",")).join(" ")}" fill="none" stroke="${ink.fresh}" stroke-width="2" stroke-linejoin="round"/>`)).join("");
  const [endX, endY] = runs.at(-1)!.at(-1)!;
  const end = `<rect x="${endX - 6}" y="${endY - 6}" width="12" height="12" fill="${look.back}"/><rect x="${endX - 4}" y="${endY - 4}" width="8" height="8" fill="${ink.fresh}"/>`;
  const limited = limit ? `<path d="M${left} ${round(y(limit.value))}H${right}" stroke="${ink.text}" stroke-width="1.5" stroke-dasharray="6 4"/>` : "";
  // The limit is named under the chart, where no line can run through its words.
  const named = limit ? lines(`- - ${limit.label}: ${say(limit.value)}`, 0, foot + 20, room, SIZE.small, ink.text) : undefined;
  const half = (right - left) / 2 - 4;
  const times = points.length === 1 ? text(right, foot + 14, clip(points[0]!.at, room, SIZE.small), SIZE.small, ink.mute, 'text-anchor="end"')
    : text(left, foot + 14, clip(points[0]!.at, half, SIZE.small), SIZE.small, ink.mute) + text(right, foot + 14, clip(points.at(-1)!.at, half, SIZE.small), SIZE.small, ink.mute, 'text-anchor="end"');
  const missing = good.length - known.length;
  return {
    tall: (named?.y ?? foot + 16) + 2,
    svg: top + grid + limited + drawn + end + times + (named?.svg ?? ""),
    alt: [`${label}: ${latest.toLowerCase()}`, `lowest ${say(Math.min(...known))}, highest ${say(Math.max(...known))}`, `from ${points[0]!.at} to ${points.at(-1)!.at}`, limit ? `${limit.label} ${say(limit.value)}` : "", missing > 0 ? `${missing} without a figure` : ""].filter(Boolean).join(", "),
  };
}
