import { bot, type Shape } from "./bot";
import { child, mix, type Place, scoped, sizeOf, standing, type Task, TASKS, thing } from "./children";
import { clip, frame, ICONS, measure, pixels, text } from "./draw";
import type { Look } from "./looks";
import { moving, type Mood } from "./motion";
import { BOLD } from "./tokens";

// The bot with its children, one for each agent at work: as the head of the panel, and on the line above the message box.
export type Kid = { id: string; task: Task; said: string; age?: number };
// `focus`: the child that was pressed, and when, by the same clock. It stops, jumps and has the parent beside it. PARENT is the bot itself.
export const PARENT = "parent";
export type Focus = { id: string; at: number };
export type FamilyOptions = { look: Look; shape: Shape; width: number; isStill?: boolean; clock?: number; focus?: Focus };
export type Drawn = { source: string; height: number; alt: string };

type Point = readonly [time: number, css: string];
const rect = (x: number, y: number, w: number, t: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${t}" fill="${fill}"/>`;
const part = (name: string, inside: string) => `<g class="${name}">${inside}</g>`;
const sharp = (inside: string) => `<g shape-rendering="crispEdges">${inside}</g>`;
const at = (x: number, y = 0) => `transform:translate(${Number(x.toFixed(1))}px,${y}px)`;
const STILL = at(0);
const STEP = ";animation-timing-function:step-end";
// Frames by their time in the round. All of a drawing run by the same clock, so they stay together and a new drawing does not move them.
const framesOf = (round: number, clock: number) => (selector: string, name: string, points: readonly Point[], timing = "") =>
  `${selector}{animation:${name} ${round.toFixed(2)}s linear -${(clock % round).toFixed(2)}s infinite${timing}}@keyframes ${name}{${points.map(([time, css]) => `${((Math.min(time, round) / round) * 100).toFixed(3)}%{${css}}`).join("")}}`;
const FEET = ".going .odd{animation:foot .44s linear infinite}.going .even{animation:foot .44s linear -.22s infinite}@keyframes foot{0%,50%,100%{transform:none}25%{transform:translateY(-4px)}}";
const TAIL = ".tail{animation:wag .5s ease-in-out infinite}@keyframes wag{0%,100%{transform:translateX(-3px)}50%{transform:translateX(3px)}}";

// More would be a crowd, and a heavy drawing.
const MOST = 6;
// As many as there is room for; who needs the user is never left out.
function fitting(kids: readonly Kid[], width: number, wide: number): { here: Kid[]; more: number } {
  const most = Math.max(1, Math.min(MOST, Math.floor(width / wide)));
  const chosen = new Set([...kids].sort((a, b) => Number(b.task === "stuck") - Number(a.task === "stuck")).slice(0, most));
  return { here: kids.filter((one) => chosen.has(one)), more: kids.length - chosen.size };
}
const needsOf = (kids: readonly Kid[]) => kids.find((one) => one.task === "stuck");
// In words: the first by name, and how many more.
const asksOf = (kids: readonly Kid[]) => {
  const [first, ...rest] = kids.filter((one) => one.task === "stuck");
  return !first ? "" : rest.length > 0 ? `${first.id} +${rest.length} need you` : `${first.id} needs you`;
};
const heldOf = (kids: readonly Kid[]) => needsOf(kids) ?? kids.find((one) => one.task === "finished");
const askedOf = (o: FamilyOptions, kids: readonly Kid[]) => (o.focus ? kids.find((one) => one.id === o.focus!.id) : undefined);
// The parent was pressed: it stops too, and answers for them all.
const isCalled = (o: FamilyOptions) => o.focus?.id === PARENT;
// It answers a press with two jumps.
const greets = (o: FamilyOptions, selector: string, high = 7) => (o.isStill || !o.focus ? "" : moving(`${selector}{animation:greet 1s ease-in-out -${Math.max(0, (o.clock ?? 0) - o.focus.at).toFixed(2)}s both}@keyframes greet{0%,50%,100%{transform:none}25%,75%{transform:translateY(-${high}px)}}`));
const moodOf = (kids: readonly Kid[]): Mood => (needsOf(kids) ? "call" : heldOf(kids) ? "happy" : "watch");
const wordsOf = (one: Kid) => [TASKS[one.task], one.said].filter(Boolean).join(" ");
const altOf = (kids: readonly Kid[]) => [`${kids.filter((one) => one.task !== "finished").length} at work`, ...kids.map((one) => `${one.id} ${wordsOf(one)}`)].join(". ");

// ---- The parent goes from child to child and looks after each, as fits what the child does: it checks its list, points the way,
// explains, or plays ball.
export type Care = "check" | "guide" | "tell" | "play" | "look";
const CARES: Record<Task, readonly Care[]> = {
  reading: ["tell", "check", "play"], searching: ["guide", "tell", "check"], building: ["check", "tell", "play"], testing: ["guide", "check", "tell"],
  queued: ["play", "tell", "play"], working: ["check", "guide", "tell"], quiet: ["look"], stuck: ["look"], finished: ["look"],
};
const STAYS: Record<Care, number> = { check: 4.4, guide: 4, tell: 4.4, play: 5.2, look: 2.6 };
const SPEED = 26;
export function careOf(tasks: readonly Task[], width: number, shape: Shape) {
  const wide = (width - 20 - (tasks.length - 1) * 4) / tasks.length;
  const mids = tasks.map((_, n) => 10 + n * (wide + 4) + wide / 2 + 12);
  // To the left of the child, and never past the edge.
  const places = mids.map((m) => Math.max(0, m - 65));
  const order = [...places.keys(), ...[...places.keys()].slice(1, -1).reverse()];
  const visits = tasks.map(() => 0);
  let time = 0;
  let from = places[0]!;
  const stops = [...order, ...order, ...order].map((n) => {
    const all = CARES[tasks[n]!];
    const asked = all[visits[n]!++ % all.length]!;
    // The dog has no hands for a list or a stick.
    const care: Care = shape !== "dog" ? asked : asked === "check" ? "look" : asked === "guide" ? "tell" : asked;
    const leaves = time;
    const stop = time + Math.abs(places[n]! - from) / SPEED;
    const one = { n, care, from, to: places[n]!, leaves, stop, ends: stop + STAYS[care] };
    [from, time] = [one.to, one.ends];
    return one;
  });
  const home = { leaves: time, stop: time + Math.abs(places[0]! - from) / SPEED };
  return { wide, mids, places, stops, home, round: home.stop };
}

function parentWith(o: FamilyOptions, plan: ReturnType<typeof careOf>, ground: number): string {
  const { look, shape, clock = 0, isStill = false } = o;
  const ink = look.ink;
  const { stops, home, places, round } = plan;
  const frames = framesOf(round, clock);
  const x = places[0]!;
  const stick = part("stick", rect(60, 6, 5, 8, look.orange) + rect(64, 3, 5, 4, ink.hold) + rect(69, 0, 5, 4, ink.hold) + rect(74, -3, 5, 4, ink.hold) + rect(79, -7, 5, 5, ink.bad));
  // It says it with pictures: dots, arrows, a tick.
  const bubble = part("bubble", rect(56, -26, 30, 18, ink.strong) + rect(58, -8, 6, 3, ink.strong) + rect(56, -5, 4, 3, ink.strong) +
    part("said0", [0, 1, 2].map((k) => rect(63 + k * 7, -19, 4, 4, look.back)).join("")) + part("said1", pixels(["#...#..", ".#...#.", "..#...#", ".#...#.", "#...#.."], 62, -22, 2.4, look.back)) + part("said2", pixels(ICONS.tick, 63, -22, 2.4, look.back)));
  const ball = part("ball", rect(58, 12, 8, 8, ink.bad) + rect(60, 14, 3, 3, ink.strong));
  const body = bot(look, 0, 0, "watch", { shape, isStill: true, isWalking: true, isRoaming: true });
  const put = (css: string) => scoped(`<g class="walk"><g transform="translate(${x} ${ground - 30}) scale(.75)"><style>.stick,.bubble,.ball{opacity:0}</style>${body}${sharp((shape === "dog" ? "" : stick) + bubble + ball)}</g></g>${css}`, "big-");
  if (isStill) return put("");
  const during = (usual: string, care: Care, then: (from: number, to: number) => Point[]): Point[] => [[0, usual], ...stops.filter((s) => s.care === care).flatMap((s): Point[] => [[s.stop, usual], ...then(s.stop, s.ends), [s.ends, usual]]), [round, usual]];
  const shown = (care: Care) => during("opacity:0", care, (a, b) => [[a + 0.3, "opacity:1"], [b - 0.3, "opacity:1"]]);
  const each = (then: (s: (typeof stops)[number]) => Point[]) => [[0, STILL] as Point, ...stops.flatMap(then), [round, STILL] as Point];
  const goes = (s: { leaves: number; stop: number }, isShown: boolean): Point => [s.leaves, s.stop > s.leaves === isShown ? "opacity:1" : "opacity:0"];
  // Over to the child and back, twice.
  const throws = (a: number) => [0, 1, 2, 3].flatMap((k): Point[] => {
    const [p, q] = k % 2 ? [20, 0] : [0, 20];
    return ([[0, 0], [0.28, -20], [0.5, -27], [0.72, -20], [1, 0]] as const).map(([share, up]): Point => [a + 0.6 + k + share, `opacity:1;${at(p + (q - p) * share, up)}`]);
  });
  return put(moving(
    frames(".walk", "tour", [...stops.flatMap((s): Point[] => [[s.leaves, at(s.from - x)], [s.stop, at(s.to - x)], [s.ends, at(s.to - x)]]), [round, STILL]]) +
    frames(".going", "going", [...stops.flatMap((s): Point[] => [goes(s, true), [s.stop, "opacity:0"]]), goes(home, true)], STEP) +
    frames(".stood", "stood", [...stops.flatMap((s): Point[] => [goes(s, false), [s.stop, "opacity:1"]]), goes(home, false)], STEP) +
    frames(".turn", "turn", [...stops.flatMap((s): Point[] => [[s.leaves, s.to < s.from ? "transform:scaleX(-1)" : "transform:none"], [s.stop, "transform:none"]]), [home.leaves, home.stop > home.leaves ? "transform:scaleX(-1)" : "transform:none"]], STEP) + ".turn{transform-origin:32px 0}" + FEET + TAIL +
    // It looks where it goes, then at the child; at its list and up again; after the ball.
    frames(".eyes", "gaze", [...stops.flatMap((s): Point[] => {
      const ahead = at(s.to < s.from ? -4 : 4);
      const near = at(5, 3);
      const there: Point[] =
        s.care === "check" ? [[s.stop + 0.8, at(0, 1)], [s.stop + 1.7, at(0, 1)], [s.stop + 1.9, near], [s.stop + 2.7, near], [s.stop + 2.9, at(0, 1)], [s.ends - 0.4, at(0, 1)]]
        : s.care === "play" ? [0, 1, 2, 3].flatMap((k): Point[] => [[s.stop + 0.8 + k, at(3, -1)], [s.stop + 1.1 + k, at(4, -4)], [s.stop + 1.5 + k, near]])
        : [[s.stop + 0.3, near], [s.ends - 0.2, near]];
      return [[s.leaves, ahead], [Math.max(s.leaves, s.stop - 0.05), ahead], ...there];
    }), [round, at(4)]]) +
    frames(".tablet", "tablet", shown("check")) +
    [0, 1, 2].map((k) => frames(`.tick-${k}`, `tick${k}`, during("opacity:0", "check", (a, b) => [[a + 0.9 + k * 0.9, "opacity:0"], [a + 1 + k * 0.9, "opacity:1"], [b - 0.1, "opacity:1"]]))).join("") +
    frames(".stick", "stick", shown("guide")) + frames(".bubble", "bubble", shown("tell")) +
    [0, 1, 2].map((k) => frames(`.said${k}`, `said${k}`, during("opacity:0", "tell", (a, b) => { const [p, q] = [a + 0.3 + k * 1.25, k === 2 ? b - 0.1 : a + 1.55 + k * 1.25]; return [[p, "opacity:0"], [p + 0.05, "opacity:1"], [q - 0.05, "opacity:1"], [q, "opacity:0"]]; }))).join("") +
    frames(".ball", "ball", [[0, `opacity:0;${STILL}`], ...stops.filter((s) => s.care === "play").flatMap((s): Point[] => [[s.stop + 0.3, `opacity:0;${STILL}`], ...throws(s.stop), [s.ends - 0.3, `opacity:0;${STILL}`]]), [round, `opacity:0;${STILL}`]]) +
    frames(".arm", "hand", each((s) =>
      s.care === "check" ? [[s.stop, STILL], [s.stop + 0.3, at(-6, 7)], [s.ends - 0.3, at(-6, 7)], [s.ends, STILL]]
      : s.care === "guide" ? [[s.stop, STILL], [s.stop + 0.3, at(0, -7)], [s.stop + 1.2, at(0, -4)], [s.stop + 1.8, at(0, -8)], [s.stop + 2.4, at(0, -4)], [s.stop + 3, at(0, -8)], [s.ends - 0.3, at(0, -7)], [s.ends, STILL]]
      : s.care === "tell" ? [[s.stop, STILL], [s.stop + 0.6, at(0, -5)], [s.stop + 1.2, STILL], [s.stop + 1.8, at(0, -5)], [s.stop + 2.4, STILL], [s.stop + 3, at(0, -5)], [s.ends - 0.3, STILL]]
      : s.care === "play" ? [[s.stop + 0.4, STILL], [s.stop + 0.7, at(0, -10)], [s.stop + 1.1, STILL], [s.stop + 2.4, at(0, -7)], [s.stop + 2.7, at(0, -10)], [s.stop + 3.1, STILL], [s.stop + 4.4, at(0, -7)], [s.ends - 0.2, STILL]]
      : [])) +
    frames(".other", "hand-too", during(STILL, "check", (a, b) => [[a + 0.3, at(6, 7)], [b - 0.3, at(6, 7)]])) +
    // It jumps as it throws, and once as it is understood.
    frames(".all", "joy", each((s) => (s.care === "play" ? [0.6, 2.6] : s.care === "tell" ? [2.9] : []).flatMap((t): Point[] => [[s.stop + t - 0.1, STILL], [s.stop + t + 0.15, at(0, -6)], [s.stop + t + 0.4, STILL]]))) +
    ".cursor{animation:cursor 1.1s step-end infinite}@keyframes cursor{50%{opacity:0}}",
  ));
}

const GROUND = 56;
// Where the parent stands at a time, on its way from child to child.
function placeAt({ places, stops, home, round }: ReturnType<typeof careOf>, clock: number): number {
  const t = clock % round;
  const now = stops.find((one) => t < one.ends);
  const along = (from: number, to: number, leaves: number, stop: number) => from + (to - from) * Math.max(0, Math.min(1, stop > leaves ? (t - leaves) / (stop - leaves) : 1));
  return now ? along(now.from, now.to, now.leaves, now.stop) : along(stops[stops.length - 1]!.to, places[0]!, home.leaves, home.stop);
}
// The family on its strip of ground, without a word: 58 high. The parent stands by who needs the user, or brings its work.
// `high` is where the parent walks and `low` where the children are; `behind` is drawn first, in place of the line of ground.
type Stage = { high?: number; low?: number; where?: Place; behind?: (plan: ReturnType<typeof careOf>) => string };
function scene(o: FamilyOptions, kids: readonly Kid[], { high = GROUND, low = GROUND, behind, where }: Stage = {}): { svg: string; mids: number[] } {
  const { look, shape, width, isStill = false, clock = 0 } = o;
  const plan = careOf(kids.map((one) => one.task), width, shape);
  const { wide, mids, places, stops, round } = plan;
  const asked = askedOf(o, kids);
  const held = asked ?? heldOf(kids);
  const isCall = isCalled(o);
  const spot = held ? places[kids.indexOf(held)]! : isCall ? (isStill ? places[0]! : placeAt(plan, o.focus!.at)) : undefined;
  const parent = spot !== undefined
    ? scoped(`${part("greets", `<g transform="translate(${spot.toFixed(1)} ${high - 30}) scale(.75)">${bot(look, 0, 0, moodOf(asked ? [asked] : kids), { shape, isStill })}</g>`)}${isStill ? "" : moving(".stroll{animation:none}")}${isCall ? greets(o, ".greets") : ""}`, "big-")
    : parentWith(o, plan, high);
  const { scale, tall, middle } = sizeOf(shape);
  const side = Math.max(0, Math.min(60, (wide / 2 - 30) / scale));
  const children = kids.map((one, n) => {
    // It answers: a jump for each ball it catches, a nod when it has understood.
    const hops = stops.filter((s) => s.n === n).flatMap((s): Point[] => (s.care === "play" ? [1.6, 3.6] : s.care === "tell" ? [3.2, 3.6] : s.care === "guide" ? [2.2] : []).flatMap((t): Point[] => [[s.stop + t - 0.2, STILL], [s.stop + t, at(0, s.care === "play" ? -7 : -4)], [s.stop + t + 0.2, STILL]]));
    const answer = one === asked ? greets(o, ".answer") : held || isCall || isStill || hops.length === 0 ? "" : moving(framesOf(round, clock)(".answer", "answer", [[0, STILL], ...hops, [round, STILL]]));
    const place = `translate(${(mids[n]! - middle * scale).toFixed(1)} ${(low + 1 - tall * scale).toFixed(1)}) scale(${scale})`;
    return scoped(`${part("answer", `<g transform="${place}">${child(look, shape, n, one.task, { side, isStill, clock, age: one.age, where })}</g>`)}${answer}`, `c${n}-`);
  }).join("");
  return { svg: (behind ? behind(plan) : sharp(rect(4, GROUND, width - 8, 2, look.ink.line))) + parent + children, mids };
}

// ---- The head of the panel. `words` adds how long and at what, under each number.
export const HEADS = ["clean", "words", "house", "yard", "parade", "spotlight", "list"] as const;
export type Head = (typeof HEADS)[number];
export const HEAD_NAMES: Record<Head, string> = { clean: "Clean", words: "With words", house: "House", yard: "Garden", parade: "Walk in a row", spotlight: "One at a time", list: "List" };
// Auto takes the one that suits who is at work: who alone needs the user by itself, a few with their words, many in a list. While another
// one answers, or two need the user, all stay in sight; and where the words have no room for all, the list has.
export type HeadChoice = Head | "auto";
export function headFor(kids: readonly Kid[], head: HeadChoice, width: number, asked = ""): Head {
  if (head !== "auto") return head;
  const stuck = kids.filter((one) => one.task === "stuck");
  const isOther = asked !== "" && asked !== PARENT && asked !== stuck[0]?.id && kids.some((one) => one.id === asked);
  if (stuck.length === 1 && !isOther) return "spotlight";
  return kids.length > 3 || fitting(kids, width - 16, 76).more > 0 ? "list" : "words";
}
const MIDDLE = 'text-anchor="middle"';
const within = (x: number, half: number, width: number) => Math.max(half + 2, Math.min(width - half - 2, x));
export function familyHead(o: FamilyOptions, all: readonly Kid[], head: Head): Drawn {
  if (head === "parade") return larger(o, 1.4, (small) => rowLine(small, all));
  if (head === "spotlight") return larger(o, 1.12, (small) => turnsLine(small, all));
  if (head === "list") return listHead(o, all);
  if (head === "house") return houseHead(o, all);
  const { look, width } = o;
  const ink = look.ink;
  const { here, more } = fitting(all, width - 16, 76);
  const { svg, mids } = scene(o, here, head === "yard" ? { behind: () => garden(o, width), where: "garden" } : {});
  // Each keeps to its own column.
  const column = (width - 16) / Math.max(1, here.length) - 4;
  const labels = here.map((one, n) => {
    const isStuck = one.task === "stuck";
    const asks = `${one.id} needs you`;
    const said = isStuck && head === "clean" && measure(asks, 11) <= column ? asks : clip(one.id, column, 11);
    const long = clip(one.said, column, 11);
    const label = text(within(mids[n]!, measure(said, 11) / 2, width), GROUND + 17, said, 11, isStuck ? ink.hold : one.id === o.focus?.id ? ink.strong : ink.mute, `${MIDDLE} ${isStuck || one.id === o.focus?.id ? BOLD : ""}`);
    if (head !== "words") return label;
    const words = clip(isStuck ? "Needs you" : one.task === "quiet" ? "No news" : TASKS[one.task], Math.min(84, column), 11);
    return label + text(within(mids[n]!, measure(words, 11) / 2, width), GROUND + 31, words, 11, isStuck ? ink.hold : ink.text, MIDDLE) +
      (long ? text(within(mids[n]!, measure(long, 11) / 2, width), GROUND + 44, long, 11, ink.mute, MIDDLE) : "");
  }).join("");
  const height = head === "words" ? 106 : 78;
  return { source: frame(width, height, svg + labels + moreOf(o, more)), height, alt: altOf(all) };
}
// Nobody at work: the parent in the same place, alone. In the house the rooms wait in the dark.
export function homeAlone(o: FamilyOptions, head: "house" | "yard", mood: Mood, more: { hasFlag?: boolean } = {}): Drawn {
  const { look, shape, width, isStill } = o;
  const { ink, back } = look;
  const stands = (ground: number) => `<g transform="translate(${(width / 2 - 24).toFixed(1)} ${ground - 30}) scale(.75)">${bot(look, 0, 0, mood, { shape, isStill, ...more })}</g>`;
  if (head === "yard") return { source: frame(width, GROUND + 6, garden(o, width) + stands(GROUND)), height: GROUND + 6, alt: "The bot, alone in its garden" };
  const count = Math.max(1, Math.min(4, Math.floor((width - 16) / 76)));
  const wide = (width - 20 - (count - 1) * 4) / count;
  const dark = mix(back, ink.strong, 0.035);
  const rooms = Array.from({ length: count }, (_, n) => {
    const x = 10 + n * (wide + 4);
    const mid = x + wide / 2;
    return rect(x, UPSTAIRS + 4, wide, DOWNSTAIRS - UPSTAIRS - 3, dark) + rect(mid - 1, UPSTAIRS + 4, 2, 4, ink.line) + rect(mid - 5, UPSTAIRS + 8, 10, 3, ink.line) +
      rect(x + 5, UPSTAIRS + 11, 14, 12, ink.line) + rect(x + 6.5, UPSTAIRS + 12.5, 11, 9, dark) + rect(x + 11.5, UPSTAIRS + 12, 1.5, 10, ink.line);
  }).join("");
  const height = DOWNSTAIRS + 6;
  return { source: frame(width, height, sharp(rect(4, UPSTAIRS, width - 8, 4, ink.ring) + rect(4, DOWNSTAIRS + 1, width - 8, 2, ink.ring) + rooms) + stands(UPSTAIRS)), height, alt: "The bot, home alone. Its rooms are empty" };
}
const moreOf = ({ look, width }: FamilyOptions, more: number) => (more > 0 ? text(width - 2, 12, `+${more}`, 11, look.ink.mute, 'text-anchor="end"') : "");

// A line of the message box, drawn larger.
function larger(o: FamilyOptions, scale: number, draw: (o: FamilyOptions) => Drawn): Drawn {
  const { source, height, alt } = draw({ ...o, width: o.width / scale });
  const tall = Math.ceil(height * scale);
  return { source: frame(o.width, tall, `<g transform="scale(${scale})">${source.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</g>`), height: tall, alt };
}
const isDark = (look: Look) => parseInt(look.back.slice(1, 3), 16) < 128;

// A garden behind them: hills, a fence, grass and flowers; stars and a moon in a dark look, the sun in a light one.
function garden({ look, isStill, clock = 0 }: FamilyOptions, width: number): string {
  const { ink, back } = look;
  const [hill, wood, grass] = [mix(back, ink.go, 0.2), mix(back, ink.strong, 0.18), mix(back, ink.go, 0.5)];
  const sky = isDark(look)
    ? pixels([".##.", "##..", "##..", ".##."], width - 30, 6, 3, mix(back, ink.hold, 0.7)) + [[30, 8], [96, 18], [150, 6], [214, 14], [282, 7]].map(([x, y]) => rect((x! / 340) * width, y!, 2, 2, mix(back, ink.strong, 0.45))).join("")
    : pixels(["..#..", ".###.", "#####", ".###.", "..#.."], width - 34, 4, 3, mix(back, ink.hold, 0.6));
  const cloud = part("cloud", rect(width * 0.3, 14, 26, 5, wood) + rect(width * 0.3 + 6, 10, 13, 4, wood) + rect(width * 0.62, 8, 20, 4, wood) + rect(width * 0.62 + 5, 5, 9, 3, wood));
  const hills = [0.16, 0.8].flatMap((mid) => [[62, 6], [46, 6], [28, 5]].map(([half, high], k) => rect(Math.max(4, width * mid - half!), GROUND - 6 * (k + 1), Math.min(width - 4, width * mid + half!) - Math.max(4, width * mid - half!), high!, hill))).join("");
  const posts = Array.from({ length: Math.floor((width - 16) / 20) + 1 }, (_, k) => rect(8 + k * 20, GROUND - 13, 3, 13, wood)).join("") + rect(4, GROUND - 10, width - 8, 2, wood) + rect(4, GROUND - 5, width - 8, 2, wood);
  const tufts = Array.from({ length: Math.floor(width / 31) }, (_, k) => rect(12 + k * 31 + ((k * 7) % 11), GROUND - 3, 2, 3, grass) + rect(15 + k * 31 + ((k * 7) % 11), GROUND - 2, 2, 2, grass)).join("");
  const flowers = [0.045, 0.34, 0.66, 0.97].map((x, k) => rect(width * x, GROUND - 6, 1.5, 6, grass) + rect(width * x - 1.5, GROUND - 9, 4.5, 4, mix(back, [ink.bad, ink.hold, ink.id][k % 3]!, 0.75))).join("");
  return scoped(sharp(sky + cloud + hills + posts + rect(4, GROUND, width - 8, 3, grass) + tufts + flowers) + (isStill ? "" : moving(framesOf(80, clock)(".cloud", "drift", [[0, STILL], [40, at(34)], [80, STILL]]))), "yard-");
}

// A house, cut open: the parent walks upstairs, and each child has its room below. The lamp says how it goes.
const [UPSTAIRS, DOWNSTAIRS] = [52, 100];
function houseHead(o: FamilyOptions, all: readonly Kid[]): Drawn {
  const { look, width, isStill, clock = 0 } = o;
  const { ink, back } = look;
  const { here, more } = fitting(all, width - 16, 76);
  const rooms = ({ wide, mids }: ReturnType<typeof careOf>) =>
    sharp(rect(4, UPSTAIRS, width - 8, 4, ink.ring) + rect(4, DOWNSTAIRS + 1, width - 8, 2, ink.ring)) +
    here.map((one, n) => {
      const mid = mids[n]!;
      const x = mid - 12 - wide / 2;
      const isAsleep = one.task === "quiet";
      const shade = one.task === "stuck" ? ink.hold : one.task === "finished" ? ink.go : ink.strong;
      const wall = rect(x, UPSTAIRS + 4, wide, DOWNSTAIRS - UPSTAIRS - 3, isAsleep ? mix(back, "#101830", isDark(look) ? 0.45 : 0.2) : mix(back, shade, 0.07));
      const beam = isAsleep || one.task === "queued" ? "" : part("beam", [[8, 9], [15, 20], [22, 32]].map(([half, down]) => `<rect x="${(mid - half!).toFixed(1)}" y="${UPSTAIRS + 4 + down!}" width="${2 * half!}" height="${DOWNSTAIRS - UPSTAIRS - 3 - down!}" fill="${one.task === "finished" ? ink.go : ink.hold}" fill-opacity="${one.task === "stuck" ? 0.12 : 0.05}"/>`).join(""));
      const lamp = rect(mid - 1, UPSTAIRS + 4, 2, 4, ink.ring) + rect(mid - 5, UPSTAIRS + 8, 10, 3, isAsleep || one.task === "queued" ? ink.ring : one.task === "finished" ? ink.go : ink.hold);
      const pane = isDark(look) ? "#24345c" : "#b9cdec";
      // A window, or a shelf with books, by turns.
      const left = x + 5;
      const thing = isAsleep || n % 2 === 0
        ? rect(left, UPSTAIRS + 11, 14, 12, ink.ring) + rect(left + 1.5, UPSTAIRS + 12.5, 11, 9, pane) + rect(left + 6.5, UPSTAIRS + 12, 1.5, 10, ink.ring) + (isAsleep ? pixels([".#", "##"], left + 9, UPSTAIRS + 14, 1.5, ink.hold) : "")
        : [[0, 8, ink.id], [3.5, 6, ink.bad], [7, 9, ink.go], [10.5, 7, ink.hold]].map(([dx, high, fill]) => rect(left + Number(dx), UPSTAIRS + 21 - Number(high), 3, Number(high), mix(back, String(fill), 0.6))).join("") + rect(left - 1, UPSTAIRS + 21, 17, 2, ink.ring);
      return scoped(sharp(wall + beam + thing + lamp) + (one.task === "stuck" && !isStill ? moving(framesOf(1.6, clock)(".beam", "call", [[0, "opacity:1"], [0.8, "opacity:.25"], [1.6, "opacity:1"]])) : ""), `room${n}-`);
    }).join("");
  const { svg, mids } = scene(o, here, { high: UPSTAIRS, low: DOWNSTAIRS, behind: rooms });
  const labels = here.map((one, n) => {
    const isStuck = one.task === "stuck";
    const words = clip(TASKS[one.task], 84, 11);
    const put = (said: string, y: number, fill: string, more = "") => text(within(mids[n]!, measure(said, 11) / 2, width), y, said, 11, fill, `${MIDDLE} ${more}`);
    return put(one.id, DOWNSTAIRS + 17, isStuck ? ink.hold : one.id === o.focus?.id ? ink.strong : ink.mute, isStuck || one.id === o.focus?.id ? BOLD : "") + put(words, DOWNSTAIRS + 31, isStuck ? ink.hold : ink.text);
  }).join("");
  const height = DOWNSTAIRS + 36;
  return { source: frame(width, height, svg + labels + moreOf(o, more)), height, alt: altOf(all) };
}

// A line for each: the small bot at its work, its number, what it does and for how long. The parent looks from one to the next.
const LINE = 26;
// In a narrow pane they stand closer to the parent, for the words.
const closer = (width: number) => (width < 250 ? 14 : 0);
function listHead(o: FamilyOptions, all: readonly Kid[]): Drawn {
  const { look, shape, width, isStill = false, clock = 0 } = o;
  const ink = look.ink;
  const { here, more } = fitting(all, MOST, 1);
  const height = Math.max(2, here.length) * LINE;
  const { tall } = sizeOf(shape);
  const asked = askedOf(o, all);
  const small = shape === "dog" ? 0.5 : 0.48;
  const top = (height - LINE * Math.max(2, here.length)) / 2;
  const parent = scoped(`${part("greets", `<g transform="translate(2 ${height / 2 - 11}) scale(.54)">${parentOf(o, moodOf(asked ? [asked] : all), heldOf(all) === undefined)}</g>`)}${isCalled(o) ? greets(o, ".greets") : ""}${isStill || heldOf(all) ? "" : moving(framesOf(here.length * 3, clock)(".eyes", "along", [...here.flatMap((_, n): Point[] => { const look = at(5, Math.round(((n + 0.5) / here.length - 0.5) * 8)); return [[n * 3 + 0.3, look], [n * 3 + 2.9, look]]; }), [here.length * 3, at(5, Math.round((0.5 / here.length - 0.5) * 8))]]))}`, "big-");
  const rows = here.map((one, n) => {
    const y = top + n * LINE;
    const isStuck = one.task === "stuck";
    const left = 110 - closer(width);
    const x = left + measure(`${one.id} `, 12) + 4;
    const word = isStuck ? "needs you" : TASKS[one.task];
    const step = measure(word, 12) > width - x - 4 ? (isStuck ? "asks" : word.replace(/ing$/, "")) : word;
    // What it does goes before for how long, where there is no room for both.
    const said = one.said && measure(step, 12) + measure(one.said, 11) + 12 <= width - x ? one.said : "";
    const time = said ? measure(said, 11) + 8 : 0;
    const body = part("hop", `<g transform="translate(${left - 48} ${(y + LINE - 3 - tall * small).toFixed(1)}) scale(${small})">${child(look, shape, n, one.task, { isStill, clock, age: one.age })}</g>`);
    return sharp(rect(58, y + LINE - 3, width - 60, 1, ink.line)) + scoped(body + (one.id === o.focus?.id ? greets(o, ".hop", 4) : ""), `c${n}-`) +
      text(left, y + 16, one.id, 12, isStuck ? ink.hold : ink.id, BOLD) + text(x, y + 16, clip(step, width - x - time - 4, 12), 12, isStuck ? ink.hold : ink.text, isStuck || one.id === o.focus?.id ? BOLD : "") +
      (said ? text(width - 2, y + 16, said, 11, ink.mute, 'text-anchor="end"') : "");
  }).join("");
  return { source: frame(width, height, parent + rows + (more > 0 ? text(24, height - 3, `+${more}`, 11, ink.mute, MIDDLE) : "")), height, alt: altOf(all) };
}

// ---- The line above the message box.
export const FAMILY_LINES = ["row", "turns", "little", "peek", "least", "train", "garden", "names"] as const;
export type FamilyLine = (typeof FAMILY_LINES)[number];
export const LINE_NAMES: Record<FamilyLine, string> = { row: "Walk in a row", turns: "One at a time", little: "Little family", peek: "Peek", least: "Smallest", train: "Train", garden: "Little garden", names: "With numbers" };
// Auto on the line: who needs the user, or one alone, by name and in words; a few in the garden, each at its work with its word; and once
// they do not all fit there, how many are at work.
export type LineChoice = FamilyLine | "auto";
export function lineFor(kids: readonly Kid[], line: LineChoice, width: number, asked = ""): FamilyLine {
  if (line !== "auto") return line;
  // While another one answers, who needs the user stays in sight beside it.
  const isOther = kids.some((one) => one.id === asked && one.task !== "stuck");
  if (kids.length < 2 || (needsOf(kids) && !isOther)) return "turns";
  return fitting(kids, width / LITTLE - 16, 76).more > 0 ? "least" : "garden";
}
const parentOf = (o: FamilyOptions, mood: Mood = "watch", isStill = true) => bot(o.look, 0, 0, mood, { shape: o.shape, isStill: o.isStill || isStill, isWalking: true });

// The head at two thirds. Only who needs the user is said in words.
const LITTLE = 0.68;
function littleLine(o: FamilyOptions, all: readonly Kid[], hasGarden = false): Drawn {
  const { look, width } = o;
  const { here, more } = fitting(all, width / LITTLE - 16, 76);
  const { svg, mids } = scene({ ...o, width: width / LITTLE }, here, hasGarden ? { behind: () => garden(o, width / LITTLE), where: "garden" } : {});
  const needs = needsOf(here);
  const said = asksOf(all);
  const label = needs ? text(within(mids[here.indexOf(needs)]! * LITTLE, measure(said, 12) / 2, width), 53, said, 12, look.ink.hold, `${MIDDLE} ${BOLD}`) : "";
  // In the garden each says in a word what it does.
  const column = width / Math.max(1, here.length) - 4;
  const middleOf = (n: number, word: string) => within(mids[n]! * LITTLE, measure(word, 11) / 2, width);
  // At the edge a long word moves inwards, so it may come too near the one before it.
  const isTight = here.some((one, n) => {
    const word = TASKS[one.task];
    const before = n > 0 ? TASKS[here[n - 1]!.task] : "";
    return measure(word, 11) > column || (n > 0 && middleOf(n, word) - middleOf(n - 1, before) < (measure(word, 11) + measure(before, 11)) / 2 + 4);
  });
  const words = !hasGarden || needs ? "" : here.map((one, n) => {
    const word = clip(isTight ? TASKS[one.task].replace(/ing$/, "") : TASKS[one.task], column, 11);
    return text(middleOf(n, word), 53, word, 11, one.id === o.focus?.id ? look.ink.strong : look.ink.mute, MIDDLE);
  }).join("");
  const height = needs || hasGarden ? 57 : 42;
  return { source: frame(width, height, `<g transform="translate(0 2) scale(${LITTLE})">${svg}</g>` + label + words + moreOf(o, more)), height, alt: altOf(all) };
}

const ROW = { gap: 34, speed: 22, rest: 5 } as const;
function rowPlan(width: number, count: number) {
  const far = Math.max(0, width - 42 - count * ROW.gap);
  const way = Math.max(0.1, far / ROW.speed);
  return { far, way, there: way + ROW.rest, round: 2 * (way + ROW.rest) };
}
// How far along they are at a time.
function rowAt(width: number, count: number, clock: number): number {
  const { far, way, there, round } = rowPlan(width, count);
  const t = clock % round;
  return t < way ? (far * t) / way : t < there ? far : t < there + way ? far * (1 - (t - there) / way) : 0;
}
// The children in a row, the parent beside them: it leads them to the right and herds them back, so that nobody runs into another. At the
// ends it explains, or plays ball. Who sleeps stays behind.
function rowLine(o: FamilyOptions, all: readonly Kid[]): Drawn {
  if (heldOf(all)) return littleLine(o, all);
  const { look, shape, width, clock = 0 } = o;
  // Pressed, they all stop where they are.
  const isStill = o.isStill === true || isCalled(o) || askedOf(o, all) !== undefined;
  const [ground, big, gap, rest] = [36, 0.56, ROW.gap, ROW.rest];
  const { here, more } = fitting(all, width - 44, gap);
  const { tall, middle } = sizeOf(shape);
  const small = shape === "dog" ? 0.46 : 0.4;
  const asleep = here.filter((one) => one.task === "quiet");
  const awake = here.filter((one) => one.task !== "quiet");
  const base = asleep.length * gap;
  const { far, way, there, round } = rowPlan(width, here.length);
  const frames = framesOf(round, clock);
  const twice = (inside: string) => part("going", inside) + part("stood", inside);
  const place = (x: number, high: number, scale: number, inside: string) => `<g transform="translate(${x} ${(ground - high * scale).toFixed(1)}) scale(${scale})">${inside}</g>`;
  const feet =
    frames(".going", "going", [[0, "opacity:1"], [way, "opacity:0"], [there, "opacity:1"], [there + way, "opacity:0"]], STEP) +
    frames(".stood", "stood", [[0, "opacity:0"], [way, "opacity:1"], [there, "opacity:0"], [there + way, "opacity:1"]], STEP) + FEET + TAIL;
  const turned = (part: string, name: string, mid: number, points: Point[]) => frames(part, name, points, STEP) + `${part}{transform-origin:${mid}px 0}`;
  const back = "transform:scaleX(-1)";
  const jumps = (times: number[], high: number): Point[] => [[0, STILL], ...times.flatMap((t): Point[] => [[t, STILL], [t + 0.2, at(0, high)], [t + 0.4, STILL]]), [round, STILL]];
  const throws = [there + way + 0.6, there + way + 2.6];
  const bubble = part("bubble", rect(17, -26, 30, 18, look.ink.strong) + rect(29, -8, 6, 3, look.ink.strong) + pixels(ICONS.tick, 24, -23, 2.4, look.back));
  const ball = part("ball", rect(-6, 10, 8, 8, look.ink.bad) + rect(-4, 12, 3, 3, look.ink.strong));
  const stop = (css: string) => (isStill ? "<style>.going,.bubble,.ball{opacity:0}</style>" : `<style>.bubble,.ball,.going{opacity:0}</style>${moving(css)}`);
  const parent = scoped(place(4 + here.length * gap, 40, big, part("hop", twice(parentOf(o))) + sharp(bubble + ball)) + stop(
    feet +
    frames(".eyes", "eyes", [[0, at(4)], [way - 0.1, at(4)], [way + 0.3, at(-5, 3)], [there - 0.3, at(-5, 3)], [there, at(-4)], [there + way, at(-4)], [there + way + 0.3, at(-5, 3)], [round - 0.3, at(-5, 3)], [round, at(4)]]) +
    turned(".turn", "turn", 32, [[0, "transform:none"], [way, back]]) +
    frames(".bubble", "bubble", [[0, "opacity:0"], [way + 0.3, "opacity:0"], [way + 0.6, "opacity:1"], [there - 0.6, "opacity:1"], [there - 0.3, "opacity:0"], [round, "opacity:0"]]) +
    frames(".hop", "hop", jumps(throws, -5)) +
    frames(".ball", "ball", [[0, `opacity:0;${STILL}`], [throws[0]! - 0.1, `opacity:0;${STILL}`], ...throws.flatMap((t): Point[] => [[t, `opacity:1;${STILL}`], [t + 0.4, `opacity:1;${at(-7, -22)}`], [t + 0.8, `opacity:1;${at(-14)}`], [t + 1.2, `opacity:1;${at(-7, -22)}`], [t + 1.6, `opacity:1;${STILL}`]]), [round - 0.4, `opacity:0;${STILL}`], [round, `opacity:0;${STILL}`]])) + (isCalled(o) ? greets(o, ".hop") : ""), "big-");
  const children = awake.map((one, k) => {
    const n = here.indexOf(one);
    const isNext = k === awake.length - 1;
    const css = feet + turned(".turn", "turn", middle, [[0, "transform:none"], [there, back], [there + way, "transform:none"]]) + turned(".front", "front", middle, [[0, "transform:none"], [there, back], [there + way, "transform:none"]]) +
      frames(".eyes", "eyes", [[0, at(3)], [there, at(-3)], [there + way, at(3)]], STEP) +
      `.thing{animation:bob .88s ease-in-out -${((clock + n * 0.2) % 0.88).toFixed(2)}s infinite}@keyframes bob{0%,100%{transform:none}50%{transform:translateY(-3px)}}` +
      frames(".hop", "hop", jumps([...[1.2, 3.2].map((t) => way + t + k * 0.12), ...(isNext ? throws.map((t) => t + 0.6) : [])], -6));
    return scoped(place(6 + (base / gap + k) * gap, tall, small, part("hop", twice(standing(look, shape, n)) + sharp(part("front", part("thing", thing(look, one.task, shape === "dog" ? 48 : 60, 14)))))) + stop(css) + (one.id === o.focus?.id ? greets(o, ".hop") : ""), `c${n}-`);
  }).join("");
  const sleepers = asleep.map((one, k) => { const n = here.indexOf(one); return scoped(place(6 + k * gap, tall, small, child(look, shape, n, "quiet", { isStill, clock })), `c${n}-`); }).join("");
  const stands = o.isStill || !isStill ? "" : ` transform="translate(${rowAt(width, here.length, o.focus!.at).toFixed(1)} 0)"`;
  const group = scoped(`<g${stands}>${part("all", "@")}</g>` + (isStill || far === 0 ? "" : moving(frames(".all", "along", [[0, STILL], [way, at(far)], [there, at(far)], [there + way, STILL], [round, STILL]]))), "row-").replace("@", parent + children);
  return { source: frame(width, 42, sharp(rect(2, ground, width - 4, 2, look.ink.line)) + sleepers + group + moreOf(o, more)), height: 42, alt: altOf(all) };
}

// The parent and one child at a time, with its number, what it does and for how long. Who needs the user stays.
function turnsLine(o: FamilyOptions, all: readonly Kid[]): Drawn {
  const { look, shape, width, isStill = false, clock = 0 } = o;
  const ink = look.ink;
  const [ground, big, small, stay] = [32, 0.56, shape === "dog" ? 0.48 : 0.42, 4.5];
  const asked = askedOf(o, all);
  const held = asked ?? heldOf(all);
  const shown = held ? [held] : isStill ? all.slice(0, 1) : all.slice(0, 8);
  // Who else needs the user is counted, while one stands here.
  const others = held ? all.filter((one) => one.task === "stuck" && one !== held).length : 0;
  const round = stay * shown.length;
  const { tall } = sizeOf(shape);
  const parent = scoped(`${part("greets", `<g transform="translate(4 ${ground - 40 * big}) scale(${big})">${parentOf(o, moodOf(asked ? [asked] : all), !held)}</g>`)}${isCalled(o) ? greets(o, ".greets") : ""}${isStill || held ? "" : moving(
    `.eyes{animation:care ${stay}s linear -${(clock % stay).toFixed(2)}s infinite}@keyframes care{0%,10%,100%{transform:translate(4px,0)}20%,55%{transform:translate(5px,4px)}65%,90%{transform:translate(4px,-1px)}}` +
    `.arm{animation:hint ${stay}s ease-in-out -${(clock % stay).toFixed(2)}s infinite}@keyframes hint{0%,20%,60%,100%{transform:none}30%,50%{transform:translateY(-7px)}40%{transform:translateY(-3px)}}`)}`, "big-");
  const cards = shown.map((one, n) => {
    const isStuck = one.task === "stuck";
    // Its number stays whole, and that it needs the user is said in the words there is room for.
    const id = isStuck ? clip(one.id, width - 92 - 12 - (others > 0 ? 20 : 0) - measure("asks ", 12), 12) : one.id;
    const x = 92 + measure(`${id} `, 12) + 4;
    const room = width - x - (shown.length > 1 ? shown.length * 7 + 8 : others > 0 ? 24 : 4);
    const words = text(92, 22, id, 12, isStuck ? ink.hold : ink.id, BOLD) + text(x, 22, clip(isStuck ? (measure("needs you", 12) <= room ? "needs you" : "asks") : [TASKS[one.task], one.said].filter(Boolean).join(one.task === "quiet" ? " " : " · "), room, 12), 12, isStuck ? ink.hold : ink.text, isStuck ? BOLD : "");
    const [comes, goes] = [n * stay, (n + 1) * stay];
    const css = shown.length < 2 ? "" : moving(
      framesOf(round, clock)(".card", "card", [...(n > 0 ? ([[0, "opacity:0"], [comes, "opacity:0"]] as Point[]) : ([[0, "opacity:0"]] as Point[])), [comes + 0.25, "opacity:1"], [goes - 0.25, "opacity:1"], [goes, "opacity:0"], ...(goes < round ? ([[round, "opacity:0"]] as Point[]) : [])]) +
      framesOf(round, clock)(".come", "come", [...(n > 0 ? ([[0, at(12)]] as Point[]) : []), [comes, at(12)], [comes + 0.35, STILL], [goes - 0.3, STILL], [goes, at(12)], ...(goes < round ? ([[round, at(12)]] as Point[]) : [])]));
    const dots = shown.length < 2 ? "" : shown.map((_, k) => rect(width - 2 - (shown.length - k) * 7, 16, 4, 4, k === n ? look.orange : ink.ring)).join("");
    // Before its turn it is not there, for who wants less motion too.
    const hidden = shown.length > 1 && n > 0 ? "<style>.card{opacity:0}</style>" : "";
    return scoped(`${part("card", part("come", `<g transform="translate(46 ${(ground - tall * small).toFixed(1)}) scale(${small})">${child(look, shape, all.indexOf(one), one.task, { isStill, clock, age: one.age })}</g>`) + words + dots)}${hidden}${css}${asked ? greets(o, ".come") : ""}`, `c${n}-`);
  }).join("");
  return { source: frame(width, 38, sharp(rect(2, ground, 78, 2, ink.line)) + parent + cards + (others > 0 ? text(width - 2, 22, `+${others}`, 12, ink.hold, `${BOLD} text-anchor="end"`) : "")), height: 38, alt: altOf(all) };
}

// They look over the edge of the message box, and come up by turns with what they work with. Once one needs the user the others stay down.
function peekLine(o: FamilyOptions, all: readonly Kid[]): Drawn {
  const { look, shape, width, isStill = false, clock = 0 } = o;
  const ink = look.ink;
  const [height, round] = [30, 9];
  const { here, more } = fitting(all, width - 62, 56);
  const wide = (width - 62) / here.length;
  const frames = framesOf(round, clock);
  const asked = askedOf(o, here);
  const [mood, needs] = [moodOf(here), needsOf(here)];
  const parent = scoped(`${part("up", `<g transform="translate(8 16) scale(.6)">${parentOf(o, mood, mood === "watch")}</g>`)}${isStill ? "" : moving(frames(".up", "up", [[0, STILL], [2, STILL], [2.4, at(0, -4)], [6, at(0, -4)], [6.4, STILL], [round, STILL]]) + (mood === "watch" ? frames(".eyes", "round", [[0, STILL], [1.8, STILL], [2.5, at(5)], [5.8, at(5)], [6.7, at(-2)], [8.1, at(-2)], [round, STILL]]) : ""))}${isCalled(o) ? greets(o, ".up") : ""}`, "big-");
  const kids = here.map((one, n) => {
    const x = 62 + wide * (n + 0.5) - 16;
    const isStuck = one.task === "stuck";
    const from = (n * 1.7) % 6;
    const css = isStuck
      ? ".up{animation:call .9s ease-in-out infinite}@keyframes call{0%,100%{transform:translateY(-5px)}50%{transform:translateY(-9px)}}"
      : one === asked ? ".up{transform:translateY(-5px)}" : one.task === "quiet" ? "" : (needs || asked ? "" : frames(".up", "up", [[0, at(0, 3)], [from, at(0, 3)], [from + 0.35, at(0, -5)], [from + 2.6, at(0, -5)], [from + 2.95, at(0, 3)], [round, at(0, 3)]])) +
        frames(".eyes", "eyes", [[0, STILL], [from + 0.5, at(-3)], [from + 1.1, at(-3)], [from + 1.4, at(3)], [from + 2.4, at(3)], [from + 2.8, STILL], [round, STILL]]);
    const body = one.task === "quiet" ? child(look, shape, n, "quiet", { isStill: true }) : standing(look, shape, n);
    const label = one === needs ? text(Math.min(x + 44, width - measure(one.id, 11) - (more > 0 ? 24 : 2)), 13, one.id, 11, ink.hold, BOLD) : "";
    return scoped(`${part("up", `<g transform="translate(${x.toFixed(1)} ${one.task === "quiet" ? 20 : isStuck ? 17 : 18}) scale(${shape === "dog" ? 0.52 : 0.46})">${body}${sharp(thing(look, one.task, shape === "dog" ? 54 : 66, isStuck ? -4 : 2))}</g>`)}${isStill ? "" : moving(css)}`, `c${n}-`) + label;
  }).join("");
  return { source: frame(width, height, parent + kids + sharp(rect(2, height - 2, width - 4, 2, ink.line)) + moreOf(o, more)), height, alt: altOf(all) };
}

// The least: small heads in a row, and one short sentence. Each has room for its tool. Their own jump is a "hop", so the row's has another name.
const STEPS = 32;
function leastLine(o: FamilyOptions, all: readonly Kid[]): Drawn {
  const { look, shape, width, isStill = false, clock = 0 } = o;
  const { here } = fitting(all, Math.max(24, width - 150), STEPS);
  const needs = needsOf(here);
  const heads = here.map((one, n) => scoped(`${part("hop", `<g transform="translate(${38 + n * STEPS} ${shape === "dog" ? 9 : 10}) scale(${shape === "dog" ? 0.36 : 0.3})">${child(look, shape, n, one.task, { isStill, clock, age: one.age })}</g>`)}${one.id === o.focus?.id ? greets(o, ".hop") : isStill ? "" : moving(framesOf(6, clock)(".hop", "skip", [[0, STILL], [n * 0.5, STILL], [n * 0.5 + 0.2, at(0, -3)], [n * 0.5 + 0.4, STILL], [6, STILL]]))}`, `c${n}-`)).join("");
  const x = 38 + here.length * STEPS + 8;
  const said = needs ? asksOf(all) : `${all.filter((one) => one.task !== "finished").length} at work`;
  return { source: frame(width, 26, scoped(`${part("greets", `<g transform="translate(2 6) scale(.42)">${parentOf(o, moodOf(here), false)}</g>`)}${isCalled(o) ? greets(o, ".greets", 4) : ""}`, "big-") + heads + text(x, 19, clip(said, width - x, 12), 12, needs ? look.ink.hold : look.ink.text, needs ? BOLD : "")), height: 26, alt: altOf(all) };
}
// A train: the parent drives, and each child has its waggon. It goes to the right, waits, and is pushed back.
function trainLine(o: FamilyOptions, all: readonly Kid[]): Drawn {
  if (heldOf(all)) return littleLine(o, all);
  const { look, shape, width, clock = 0 } = o;
  const { ink, back } = look;
  const isStill = o.isStill === true || isCalled(o) || askedOf(o, all) !== undefined;
  const { here, more } = fitting(all, width - 44, ROW.gap);
  const { far, way, there, round } = rowPlan(width, here.length);
  const ground = 36;
  const { tall } = sizeOf(shape);
  const small = shape === "dog" ? 0.42 : 0.38;
  const frames = framesOf(round, clock);
  const wheel = (x: number) => `<g transform="translate(${x} ${ground - 7})">${part("wheel", rect(0, 0, 7, 7, ink.mute) + rect(1.5, 1.5, 2, 2, back))}</g>`;
  const box = (x: number, wide: number, fill: string) => rect(x, ground - 14, wide, 9, fill) + rect(x, ground - 14, wide, 2, mix(fill, "#ffffff", 0.25)) + wheel(x + 4) + wheel(x + wide - 11);
  const waggons = here.map((one, n) => {
    const x = 4 + n * ROW.gap;
    const isAsleep = one.task === "quiet";
    const body = isAsleep ? child(look, shape, n, "quiet", { isStill: o.isStill, clock }) : standing(look, shape, n) + sharp(thing(look, one.task, shape === "dog" ? 48 : 58, 6));
    const hops = [way + 1 + n * 0.25, there + way + 1 + n * 0.25].flatMap((t): Point[] => [[t, STILL], [t + 0.2, at(0, -5)], [t + 0.4, STILL]]);
    return scoped(part("hop", `<g transform="translate(${x + 1} ${(ground - 11 - tall * small).toFixed(1)}) scale(${small})">${body}</g>`) + (one.id === o.focus?.id ? greets(o, ".hop", 5) : isStill || isAsleep ? "" : moving(frames(".hop", "hop", [[0, STILL], ...hops, [round, STILL]]))), `c${n}-`) +
      sharp(box(x, 30, mix(back, [ink.id, ink.go, ink.hold, ink.bad][n % 4]!, 0.6)) + rect(x + 30, ground - 9, 4, 2, ink.mute));
  }).join("");
  const x = 4 + here.length * ROW.gap;
  const engine = scoped(part("hop", `<g transform="translate(${x} ${ground - 12 - 40 * 0.42}) scale(.42)">${parentOf(o)}</g>`) + (isCalled(o) ? greets(o, ".hop", 5) : ""), "big-") +
    sharp(box(x, 34, look.orange) + rect(x + 28, ground - 22, 5, 8, ink.mute) + rect(x + 27, ground - 24, 7, 2, ink.strong)) +
    (isStill ? "" : [0, 1, 2].map((k) => part(`puff${k}`, rect(x + 28, ground - 29, 4, 4, ink.mute))).join(""));
  const turns = `transform:rotate(${Math.round((far / 22) * 360)}deg)`;
  const css = isStill ? "" : moving(
    (far === 0 ? "" : frames(".all", "along", [[0, STILL], [way, at(far)], [there, at(far)], [there + way, STILL], [round, STILL]]) + frames(".wheel", "spin", [[0, "transform:rotate(0deg)"], [way, turns], [there, turns], [there + way, "transform:rotate(0deg)"], [round, "transform:rotate(0deg)"]])) + ".wheel{transform-origin:3.5px 3.5px}" +
    [0, 1, 2].map((k) => `.puff${k}{animation:puff 2.4s ease-out -${((clock + k * 0.8) % 2.4).toFixed(2)}s infinite}`).join("") + "@keyframes puff{0%{opacity:0;transform:none}15%{opacity:.8}100%{opacity:0;transform:translate(-9px,-8px)}}");
  const stands = o.isStill || !isStill ? "" : ` transform="translate(${rowAt(width, here.length, o.focus!.at).toFixed(1)} 0)"`;
  const ties = Array.from({ length: Math.floor((width - 8) / 12) }, (_, k) => rect(6 + k * 12, ground + 2, 5, 2, ink.line)).join("");
  return { source: frame(width, 42, sharp(rect(2, ground, width - 4, 2, ink.ring) + ties) + `<g${stands}>${part("all", waggons + engine)}</g>${css}` + moreOf(o, more)), height: 42, alt: altOf(all) };
}

// Each with its number under it.
function namesLine(o: FamilyOptions, all: readonly Kid[]): Drawn {
  const { look, shape, width, isStill = false, clock = 0 } = o;
  const ink = look.ink;
  const { here, more } = fitting(all, width - 44, 56);
  const { scale, tall, middle } = { ...sizeOf(shape), scale: shape === "dog" ? 0.5 : 0.48 };
  const needs = heldOf(all) !== undefined;
  const kids = here.map((one, n) => {
    const mid = namesAt(width, here.length, n);
    const isStuck = one.task === "stuck";
    const isAsked = one.id === o.focus?.id;
    const css = isAsked ? greets(o, ".hop", 4) : isStill || needs || one.task === "quiet" ? "" : moving(framesOf(8, clock)(".hop", "skip", [[0, STILL], [n, STILL], [n + 0.2, at(0, -4)], [n + 0.4, STILL], [8, STILL]]));
    return scoped(part("hop", `<g transform="translate(${(mid - middle * scale).toFixed(1)} ${(25 - tall * scale).toFixed(1)}) scale(${scale})">${child(look, shape, n, one.task, { isStill, clock, age: one.age })}</g>`) + css, `c${n}-`) +
      text(within(mid, measure(one.id, 11) / 2, width), 38, one.id, 11, isStuck ? ink.hold : isAsked ? ink.strong : ink.mute, `${MIDDLE} ${isStuck || isAsked ? BOLD : ""}`);
  }).join("");
  const parent = scoped(`${part("greets", `<g transform="translate(2 5) scale(.5)">${parentOf(o, moodOf(all), !needs)}</g>`)}${isCalled(o) ? greets(o, ".greets", 4) : ""}`, "big-");
  return { source: frame(width, 42, sharp(rect(2, 25, width - 4, 1, ink.line)) + parent + kids + moreOf(o, more)), height: 42, alt: altOf(all) };
}
const namesAt = (width: number, count: number, n: number) => 44 + (Math.min(96, (width - 44) / count)) * (n + 0.5);
export function familyLine(o: FamilyOptions, all: readonly Kid[], line: FamilyLine): Drawn {
  return { row: rowLine, turns: turnsLine, little: littleLine, peek: peekLine, least: leastLine, train: trainLine, garden: (o: FamilyOptions, all: readonly Kid[]) => littleLine(o, all, true), names: namesLine }[line](o, all);
}

// ---- Who is where, for a press: the drawing itself hears none. `clock` is now, for they move.
type Spots = { parent: readonly [left: number, right: number]; kids: { id: string; x: number }[] };
function spotsOf(o: FamilyOptions, all: readonly Kid[], kind: Head | FamilyLine): Spots {
  const { width, shape, clock = 0 } = o;
  const asked = askedOf(o, all);
  const at = (here: readonly Kid[], x: (n: number) => number) => here.map((one, n) => ({ id: one.id, x: x(n) }));
  if (kind === "parade" || kind === "spotlight") {
    const by = kind === "parade" ? 1.4 : 1.12;
    const { parent, kids } = spotsOf({ ...o, width: width / by }, all, kind === "parade" ? "row" : "turns");
    return { parent: [parent[0] * by, parent[1] * by], kids: kids.map((one) => ({ id: one.id, x: one.x * by })) };
  }
  if (kind === "list") return { parent: [0, 44], kids: at(fitting(all, MOST, 1).here, () => 78 - closer(width)) };
  if (kind === "names") {
    const { here } = fitting(all, width - 44, 56);
    return { parent: [0, 36], kids: at(here, (n) => namesAt(width, here.length, n)) };
  }
  if (kind === "train" && !heldOf(all)) {
    const { here } = fitting(all, width - 44, ROW.gap);
    const along = o.isStill ? 0 : rowAt(width, here.length, asked || isCalled(o) ? o.focus!.at : clock);
    const start = 4 + here.length * ROW.gap + along;
    return { parent: [start, start + 34], kids: at(here, (n) => 19 + n * ROW.gap + along) };
  }
  if (kind === "peek") {
    const { here } = fitting(all, width - 62, 56);
    return { parent: [0, 56], kids: at(here, (n) => 62 + ((width - 62) / here.length) * (n + 0.5)) };
  }
  if (kind === "least") {
    const { here } = fitting(all, Math.max(24, width - 150), STEPS);
    return { parent: [0, 34], kids: at(here, (n) => 48 + n * STEPS) };
  }
  if (kind === "turns") {
    const held = asked ?? heldOf(all);
    const shown = held ? [held] : o.isStill ? all.slice(0, 1) : all.slice(0, 8);
    const one = shown[Math.floor((clock % (shown.length * 4.5)) / 4.5)]!;
    // Its words are its own too.
    return { parent: [0, 40], kids: [60, 100, 140, 180, 220, 260, 300, 340].map((x) => ({ id: one.id, x })) };
  }
  if (kind === "row" && !heldOf(all)) {
    const { here } = fitting(all, width - 44, ROW.gap);
    const asleep = here.filter((one) => one.task === "quiet");
    const awake = here.filter((one) => one.task !== "quiet");
    const along = o.isStill ? 0 : rowAt(width, here.length, asked || isCalled(o) ? o.focus!.at : clock);
    const start = 4 + here.length * ROW.gap + along;
    return { parent: [start, start + 36], kids: [...asleep.map((one, k) => ({ id: one.id, x: 18 + k * ROW.gap })), ...awake.map((one, k) => ({ id: one.id, x: 18 + (asleep.length + k) * ROW.gap + along }))] };
  }
  const scale = ["little", "row", "train", "garden"].includes(kind) ? LITTLE : 1;
  const { here } = fitting(all, width / scale - 16, 76);
  const plan = careOf(here.map((one) => one.task), width / scale, shape);
  const held = asked && here.includes(asked) ? asked : heldOf(here);
  const place = held ? plan.places[here.indexOf(held)]! : o.isStill ? plan.places[0]! : placeAt(plan, isCalled(o) ? o.focus!.at : clock);
  return { parent: [place * scale, (place + 48) * scale], kids: at(here, (n) => plan.mids[n]! * scale) };
}
// Who stands at `x`, and `y` down: a child's id, PARENT, or nobody. A child goes before the parent, which walks behind it.
export function familyAt(o: FamilyOptions, all: readonly Kid[], kind: Head | FamilyLine, x: number, y?: number): string {
  if (all.length === 0) return "";
  // These have floors: how far down counts too.
  if (kind === "list" && y !== undefined) return x < 48 ? PARENT : (fitting(all, MOST, 1).here[Math.floor(y / LINE)]?.id ?? "");
  if (kind === "house" && y !== undefined && y < UPSTAIRS + 4) return PARENT;
  // The words under them are of the one they name.
  const needs = needsOf(all);
  const isLine = (["row", "train", "little", "garden"] as string[]).includes(kind) || (kind === "parade" && needs !== undefined);
  const isUnder = y !== undefined && (isLine ? y >= (kind === "parade" ? 60 : 43) : ["words", "yard", "clean"].includes(kind) && y >= GROUND + 6);
  if (isUnder && isLine && needs) return needs.id;
  const { parent, kids } = spotsOf(o, all, kind);
  const near = [...kids].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]!;
  const far = Math.abs(near.x - x);
  // Downstairs there are only children, each with its whole room.
  if (far <= 14 || (kind === "house" && y !== undefined) || isUnder) return near.id;
  if (x >= parent[0] - 4 && x <= parent[1] + 4) return PARENT;
  return far <= 44 ? near.id : "";
}
export function familyPlace(o: FamilyOptions, all: readonly Kid[], kind: Head | FamilyLine, id: string): number {
  const { parent, kids } = spotsOf(o, all, kind);
  return kids.find((one) => one.id === id)?.x ?? (parent[0] + parent[1]) / 2;
}
