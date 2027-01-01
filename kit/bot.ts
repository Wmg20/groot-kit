import { ICONS, pixels } from "./draw";
import { dog, dogMoves, HIDDEN, poseOf } from "./dog";
import type { Look } from "./looks";
import { CURSOR, MOVES, moving, type Mood, RAISE, RAISED } from "./motion";

// The versions of the bot. They share their legs, arms, moves, flag and marks; the user picks one.
export const SHAPES = [
  ["prompt", "Prompt"], // a little terminal, whose face is the prompt
  ["classic", "Classic"], // the first one
  ["lamp", "Lamp"], // a lamp on its head has the colour of the state
  ["visor", "Visor"], // lit eyes in a dark visor
  ["eye", "One eye"],
  ["hover", "Hover"], // no legs: it floats over its shadow
  ["sprout", "Sprout"], // two leaves, which hang when something is wrong
  ["outline", "Outline"], // only its edge
  ["dog", "Dog"], // from the side: it turns round, wags its tail, and its collar has the colour of the state
] as const;
export type Shape = (typeof SHAPES)[number][0];
// A saved name may be from another version of the kit.
export const shapeOf = (name: unknown): Shape => SHAPES.find(([key]) => key === name)?.[0] ?? "prompt";

// The bot, 64 by 40, alive in its mood. Leave 28px on its left, 39px on its right and 14px above for its moves, its flag and its marks.
// `isStill` holds it in its pose, for a user who switched its motion off and for a bot at rest: an arm that would wave stays up.
// `hasFlag`: something was done and the user has not looked yet. Its flag stays beside it, whatever its mood is by then.
// `isWalking`: it is on its way along a line, so the dog keeps all its paws on the ground. `isRoaming`: it stops on its
// way, and has with it what it needs for that; `roaming` moves it.
const SMILES: readonly Mood[] = ["hop", "cheer", "done", "dance", "hello", "happy"];
const FINISHED: readonly Mood[] = ["done", "cheer"];
export type BotOptions = { isStill?: boolean; hasFlag?: boolean; shape?: Shape; isWalking?: boolean; isRoaming?: boolean };
export function bot(look: Look, x: number, y: number, mood: Mood, { isStill = false, hasFlag = false, shape = "prompt", isWalking = false, isRoaming = false }: BotOptions = {}): string {
  const INK = look.ink;
  const part = (name: string, inside: string) =>
    `<g class="${name}">${inside}</g>`;
  const box = (left: number, top: number, wide: number, tall: number) =>
    `<rect x="${x + left}" y="${y + top}" width="${wide}" height="${tall}"/>`;
  const paint = (ink: string, inside: string) => `<g fill="${ink}">${inside}</g>`;
  const lit: Partial<Record<Mood, string>> = {
    work: INK.fresh, call: INK.hold, knock: INK.hold, ping: INK.accent, alarm: INK.bad, done: INK.go, cheer: INK.go, sleep: INK.mute, tired: INK.mute,
  };
  const light = lit[mood] ?? INK.strong;
  const isSmiling = SMILES.includes(mood);
  const eyes = (ink: string, top: number, ...places: number[]) => {
    const eye = (at: number) =>
      mood === "sleep"
        ? box(at - 2, top + 5, 8, 2)
        : mood === "tired"
          ? box(at - 1, top + 3, 6, 4)
          : isSmiling
            ? box(at, top, 4, 3) + box(at - 3, top + 3, 3, 3) + box(at + 4, top + 3, 3, 3)
            : ["alarm", "ping", "task"].includes(mood)
              ? box(at - 1, top - 2, 6, 10)
              : box(at, top, 4, 8);
    return paint(ink, part("eyes", part("lid", places.map(eye).join(""))));
  };
  // The face of Prompt: >_ at ease, >? when it needs the user, >! when something broke; eyes where it smiles, sleeps or is tired.
  const prompt = () => {
    if (isSmiling || mood === "sleep" || mood === "tired") return eyes(light, 10, 18, 42);
    const sign = (rows: string[], left: number, top: number) => pixels(rows, x + left, y + top, 4, "inherit");
    const said =
      mood === "call" || mood === "knock" || mood === "ping"
        ? sign(["###", "..#", ".#.", "...", ".#."], 33, 6)
        : mood === "alarm"
          ? sign(["#", "#", "#", ".", "#"], 37, 6)
          : part("cursor", box(33, 18, 12, 4));
    return paint(light, part("eyes", sign(["#..", ".#.", "#.."], 17, 10) + said));
  };
  // One large eye: its white is the dark of the sheet, and what looks out of it is lit.
  const single = () =>
    mood === "sleep"
      ? paint(look.back, box(24, 13, 16, 3))
      : isSmiling
        ? pixels([".##.", "#..#"], x + 24, y + 7, 4, look.back)
        : mood === "tired"
          ? paint(look.back, box(24, 12, 16, 8)) + paint(light, box(29, 14, 6, 4))
          : paint(look.back, box(24, 4, 16, 16)) + part("eyes", paint(light, box(29, 9, 6, 6)));
  const isLow = mood === "sleep" || mood === "alarm" || mood === "tired";
  const leaves = () =>
    paint(
      INK.go,
      box(30, -6, 4, 6) +
        (isLow
          ? box(34, -6, 8, 4) + box(40, -2, 4, 4) + box(22, -6, 8, 4) + box(20, -2, 4, 4)
          : box(34, -10, 8, 4) + box(38, -14, 8, 4) + box(22, -10, 8, 4) + box(18, -14, 8, 4)),
    );
  const feet = (odd: string, even: string) => {
    const going = part("odd", odd) + part("even", even);
    return isRoaming ? part("going", going) + part("stood", odd + even) : going;
  };
  const legs = (top = 28) =>
    part("legs", feet(box(12, top, 4, 40 - top) + box(40, top, 4, 40 - top), box(20, top, 4, 40 - top) + box(48, top, 4, 40 - top)));
  // What it takes out on its way: a phone in one hand, a tablet with tasks to tick off in both.
  const things = () =>
    part("phone", paint(INK.mute, box(57, 1, 11, 17)) + part("lit", paint(INK.fresh, box(59, 4, 7, 10))) + box(62, 14, 6, 5)) +
    part(
      "tablet",
      paint(INK.mute, box(11, 22, 42, 18)) +
        paint(look.back, box(13, 24, 38, 14)) +
        [0, 1, 2]
          .map((n) => paint(INK.ring, box(16, 25 + n * 4, 3, 3)) + part(`tick-${n}`, paint(INK.go, box(16, 25 + n * 4, 3, 3))) + paint(INK.text, box(22, 26 + n * 4, [22, 16, 20][n]!, 1)))
          .join("") +
        box(8, 27, 6, 7) + box(50, 27, 6, 7),
    );
  const arms = (top = 16, wide = 10, tall = 8) => part("other", box(0, top, wide, tall)) + part("arm", box(64 - wide, top, wide, tall));
  const trunk = (inside: string) => part("trunk", inside + (isRoaming && shape !== "dog" ? things() : ""));
  const isPerked = RAISED.includes(mood) || isSmiling || mood === "ping";
  const BODIES: Record<Shape, () => string> = {
    classic: () => legs() + trunk(box(8, 0, 48, 32) + arms() + eyes(look.back, 8, 16, 44)),
    prompt: () => legs() + trunk(box(8, 0, 48, 32) + arms() + paint(look.back, box(12, 4, 40, 24)) + prompt()),
    lamp: () =>
      legs() + trunk(box(8, 2, 48, 30) + box(30, -4, 4, 6) + arms() + part("lamp", paint(lit[mood] ?? INK.ring, box(26, -12, 12, 8))) + eyes(look.back, 10, 16, 44)),
    visor: () =>
      legs() + trunk(box(12, -2, 40, 4) + box(8, 2, 48, 30) + arms() + box(4, 9, 4, 8) + box(56, 9, 4, 8) + paint(look.back, box(8, 5, 48, 16)) + eyes(light, 9, 18, 42)),
    eye: () => legs() + trunk(box(20, -4, 24, 4) + box(12, 0, 40, 4) + box(8, 4, 48, 28) + arms() + part("lid", single())),
    hover: () =>
      paint(INK.line, box(18, 38, 28, 2)) +
      paint(INK.hold, part("odd", box(18, 26, 6, 4)) + part("even", box(40, 26, 6, 4))) +
      trunk(box(16, -3, 32, 4) + box(8, 1, 48, 20) + box(14, 21, 36, 4) + arms(9) + eyes(look.back, 5, 16, 44)),
    sprout: () => legs() + trunk(box(12, 0, 40, 4) + box(8, 4, 48, 28) + arms() + leaves() + eyes(look.back, 9, 16, 44)),
    outline: () => legs(32) + trunk(box(8, 0, 48, 4) + box(8, 28, 48, 4) + box(8, 0, 4, 32) + box(52, 0, 4, 32) + arms(16, 8, 4) + eyes(look.orange, 9, 20, 40)),
    dog: () => dog(look, x, y, mood, { isWalking, isRoaming, isRaised: RAISED.includes(mood) && !isWalking, isSmiling, isLow, light: lit[mood] ?? INK.ring, eyes, feet }),
  };
  // The flag goes up its pole once, as the thing is done; after that it is just there.
  const isFlagged = hasFlag || FINISHED.includes(mood);
  const flag = isFlagged
    ? `<g fill="${INK.ring}">${box(-8, -10, 2, 50)}</g>` +
      part("flag", `<g fill="${INK.go}">${box(-28, -10, 20, 14)}</g>` + pixels(ICONS.tick, x - 23, y - 7, 2, look.back))
    : "";
  const mark = (
    rows: string[],
    left: number,
    top: number,
    px: number,
    ink: string,
  ) => part("mark", pixels(rows, x + left, y + top, px, ink));
  // Over its head, or beside what grows there.
  const dots = shape === "lamp" || shape === "sprout" ? [62, 70, 78] : [22, 30, 38];
  // Over the head of who sleeps: the dog lies on the ground.
  const doze = shape === "dog" && (isRoaming || poseOf(mood, isWalking) === "lie") ? 13 : 0;
  const marks: Record<Mood, string> = {
    sleep:
      mark(ICONS.sleep, 60, doze, 2, INK.mute) +
      mark(ICONS.sleep, 71, doze - 9, 1.5, INK.mute),
    work: dots
      .map((left) => mark(["#"], left, -8, 4, INK.fresh))
      .join(""),
    think: dots
      .map((left) => mark(ICONS.dot, left, -8, 4, INK.mute))
      .join(""),
    alarm: mark(ICONS.alert, 64, -4, 3, INK.bad),
    ping: mark(ICONS.alert, 64, -4, 3, look.orange),
    task: mark(ICONS.spark, 64, -6, 3, INK.go),
    comment: mark(ICONS.comment, 62, -12, 2, INK.id),
    hello: isFlagged ? "" : mark(ICONS.sun, -22, -8, 2, INK.hold),
    tired: mark(ICONS.sleep, 60, 0, 2, INK.mute),
    done:
      mark(ICONS.spark, 72, 8, 3, INK.hold) + mark(ICONS.spark, 82, -2, 3, INK.go),
    cheer:
      mark(ICONS.spark, 72, 8, 3, INK.hold) + mark(ICONS.spark, 82, -2, 3, INK.go),
    dance:
      (isFlagged ? "" : mark(ICONS.note, -26, 0, 2.5, INK.fresh)) +
      mark(ICONS.note, 82, 2, 2.5, INK.hold),
    // The edge that it knocks on, and the knock.
    knock:
      `<g fill="${INK.ring}">${box(92, -10, 2, 50)}</g>` +
      mark(["..#", "...", "#..", "...", "..#"].map((row) => [...row].reverse().join("")), 96, 6, 2, INK.hold),
    call: "",
    watch: "",
    hop: "",
    happy: "",
  };
  return (
    (RAISED.includes(mood) ? "<style>.arm{transform:translateY(-8px)}</style>" : "") +
    // Beside the edge, once it has knocked.
    (mood === "knock" ? "<style>.all{transform:translateX(24px)}.mark{opacity:0}</style>" : "") +
    (isRoaming ? "<style>.stood,.phone,.tablet,.doze{opacity:0}.arm{transform:none}</style>" : "") +
    (shape === "dog" ? HIDDEN : "") +
    (isStill ? "" : moving(`.legs,.turn{transform-origin:${x + 32}px 0}` + MOVES[mood] + (shape === "dog" ? dogMoves(mood, isLow, isPerked, isWalking) : "") + CURSOR + (FINISHED.includes(mood) ? RAISE : ""))) +
    `<g shape-rendering="crispEdges">${flag}</g><g shape-rendering="crispEdges" class="stroll">${part(
      "all",
      paint(look.orange, BODIES[shape]()),
    )}${marks[mood]}${isRoaming ? part("doze", part("doze-at", pixels(ICONS.sleep, x + 60, y + (doze || 2), 2, INK.mute))) : ""}</g>`
  );
}
