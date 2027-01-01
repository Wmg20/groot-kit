import { turnsRound } from "./dog";
// Motion. The bot glides from pose to pose: it eases into and out of each, and every loop ends where it began. Its parts keep their
// hard pixel edges, so they move by whole pixels of the screen. Each move is CSS for a drawing's own <style>,
// which names the parts of the bot: .all, .trunk, .arm, .other, .legs, .odd, .even, .eyes, .lid, .cursor, .mark, .flag, .stroll; and on its way
// .going, .stood, .phone, .tablet, .tick-n, .doze.

// The moods: a moment's joy first, the weakest first, then the standing ones.
export const JOYS = ["hop", "dance", "hello", "ping", "comment", "task", "done", "cheer"] as const;
export const STANDING = ["think", "work", "alarm", "knock", "call", "tired", "watch", "happy", "sleep"] as const;
export type Joy = (typeof JOYS)[number];
export type Mood = Joy | (typeof STANDING)[number];

// What an agent is doing, and the mood that says so. Hooks: turn.start, turn.step, tool.call, turn.complete.
export const ACTIVITY = {
  idle: "sleep",
  thinking: "think",
  tool: "work",
  background: "watch",
  permission: "knock",
  failed: "alarm",
  finished: "done",
} as const satisfies Record<string, Mood>;

// How long a moment lasts, in milliseconds: a press, a try-out or one step of a tour, and news.
export const MOMENT = { press: 1200, step: 4000, news: 8000 } as const;
// How long the bot goes on moving after the last thing that happened. Then it rests in its pose: what moves for ever is not news.
export const SETTLES = 20000;

// A stronger joy takes the place of a weaker one, never the other way round.
export function stronger(was: string, now: Joy): string {
  return JOYS.indexOf(now) >= JOYS.findIndex((one) => one === was) ? now : was;
}

const LOOP = "ease-in-out infinite";
export const BLINK =
  `.lid{animation:lid 4s ${LOOP}}@keyframes lid{0%,93%,100%{transform:none}96%,97%{transform:scaleY(.1)}}`;
// The cursor of its prompt goes on and off, as cursors do. The flag goes up its pole, a little too far, and settles.
export const CURSOR = ".cursor{animation:cursor 1.1s step-end infinite}@keyframes cursor{50%{opacity:0}}";
export const RAISE =
  ".flag{animation:raise .9s ease-out 1}@keyframes raise{0%{transform:translateY(36px)}75%{transform:translateY(-3px)}100%{transform:none}}";
// A step to one side with a jump, back, and to the other; the arms go up in turn and the legs kick.
export const DANCE =
  `.all{animation:dance 2.4s ${LOOP}}@keyframes dance{0%,50%,100%{transform:none}12.5%{transform:translate(-12px,-7px)}25%{transform:translate(-20px,0)}37.5%{transform:translate(-8px,-7px)}62.5%{transform:translate(12px,-7px)}75%{transform:translate(20px,0)}87.5%{transform:translate(8px,-7px)}}` +
  `.arm{animation:up .6s ${LOOP}}.other{animation:up .6s ${LOOP} -.3s}@keyframes up{0%,100%{transform:translateY(2px)}50%{transform:translateY(-12px)}}` +
  `.odd{animation:kick .6s ${LOOP}}.even{animation:kick .6s ${LOOP} -.3s}@keyframes kick{0%,100%{transform:none}50%{transform:translate(2px,-4px)}}`;
// Legs that walk to the right: a foot on the ground goes back as fast as the body goes on, so it does not slide, and is lifted on its
// way to the front. `.legs`, or `.turn` for a bot seen from its side, is turned round for the way back. GAIT is how far a foot reaches to either side, `beat` one step of both.
export const GAIT = 3;
const gait = (beat: number, since = 0) =>
  `.odd{animation:gait ${beat.toFixed(3)}s linear ${(-(since % beat)).toFixed(3)}s infinite}.even{animation:gait ${beat.toFixed(3)}s linear ${(-(since % beat) - beat / 2).toFixed(3)}s infinite}` +
  `@keyframes gait{0%,100%{transform:translate(${GAIT}px,0)}50%{transform:translate(-${GAIT}px,0)}75%{transform:translate(0,-4px)}}`;
// A walk across its half of the card and back, with a short stop at each end. It begins in the middle.
export const STROLL =
  ".stroll{animation:stroll 10s linear -2.25s infinite}@keyframes stroll{0%,95%,100%{transform:translateX(-28px)}45%,50%{transform:translateX(28px)}}" +
  `.legs,.turn{animation:turn-legs 10s step-end -2.25s infinite}@keyframes turn-legs{0%{transform:none}48%{transform:scaleX(-1)}98%{transform:none}}${gait(0.96)}`;
// A hop in the order a body makes it: it crouches first, leaves fast, hangs at the top, and gives way as it lands. The legs stay
// where they are while the trunk sinks.
export const HOP =
  ".all{animation:hop .8s infinite}@keyframes hop{0%,20%{transform:none;animation-timing-function:cubic-bezier(.2,.7,.4,1)}48%{transform:translateY(-9px);animation-timing-function:cubic-bezier(.6,0,.8,.3)}74%,100%{transform:none}}" +
  `.trunk{animation:give .8s ${LOOP}}@keyframes give{0%,100%{transform:none}14%{transform:translateY(3px)}26%{transform:translateY(-1px)}48%,72%{transform:none}84%{transform:translateY(3px)}}`;
// Breath, for who waits.
export const BREATHE =
  `.trunk{animation:breathe 2.6s ${LOOP}}@keyframes breathe{0%,100%{transform:none}50%{transform:translateY(1.5px)}}`;
export const WAVE =
  `.arm{animation:wave .7s ${LOOP}}@keyframes wave{0%,100%{transform:translateY(-4px)}50%{transform:translateY(-11px)}}`;
export const FLASH =
  `.mark{animation:flash 1s ${LOOP}}@keyframes flash{0%,100%{opacity:1}50%{opacity:.25}}`;
export const SWAY =
  "@keyframes sway{0%,100%{transform:none}25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}";
export const DRIFT =
  "@keyframes drift{0%{opacity:0;transform:translateY(4px)}40%{opacity:1}100%{opacity:0;transform:translateY(-5px)}}";
export const SPARKLE =
  `.mark{animation:spark .8s ${LOOP}}.mark+.mark{animation-delay:-.4s}@keyframes spark{0%,100%{opacity:1}50%{opacity:0}}`;
// Three dots, one after the other.
const DOTS = (seconds: number) =>
  `.mark{animation:dot ${seconds}s ${LOOP}}.mark+.mark{animation-delay:${((-seconds * 2) / 3).toFixed(2)}s}.mark+.mark+.mark{animation-delay:${(-seconds / 3).toFixed(2)}s}@keyframes dot{0%,20%,100%{opacity:1}45%,75%{opacity:.25}}`;
// The moods that wave. Without the motion the arm is held up, so that the pose still says it.
export const RAISED: readonly Mood[] = ["knock", "call", "hello", "comment", "task"];
export const MOVES: Record<Mood, string> = {
  ping: HOP + FLASH,
  task: HOP + WAVE + FLASH,
  comment: `${BLINK}.eyes{transform:translateX(4px)}${WAVE}.mark{animation:pop 1s ${LOOP}}@keyframes pop{0%,100%{transform:none}50%{transform:translateY(-3px)}}`,
  hello: `${WAVE}.all{animation:sway 1.4s ${LOOP}}${SWAY}${FLASH}`,
  happy: `${BREATHE}.all{animation:sway 2.8s ${LOOP}}${SWAY}`,
  // Nods off, then starts awake.
  tired:
    `.trunk{animation:nod 5s ${LOOP}}@keyframes nod{0%,86%,100%{transform:none}30%{transform:translateY(1px)}50%{transform:translateY(3px)}70%{transform:translateY(5px)}77%{transform:translateY(-1px)}}` +
    `.lid{animation:droop 5s ${LOOP}}@keyframes droop{0%,20%,78%,100%{transform:none}50%,72%{transform:scaleY(.4)}}` +
    `.mark{animation:drift 5s linear infinite backwards}${DRIFT}`,
  done: DANCE + SPARKLE,
  sleep:
    `.trunk{animation:breathe 5s ${LOOP}}@keyframes breathe{0%,100%{transform:none}50%{transform:translateY(2px)}}` +
    `.mark{animation:drift 4.5s linear infinite}.mark+.mark{animation:drift 4.5s linear -3s infinite}${DRIFT}`,
  // Looks up, and its dots come one by one, slower than for work.
  think: `${BLINK}${BREATHE}.eyes{animation:ponder 4.8s ${LOOP}}@keyframes ponder{0%,42%,100%{transform:translate(3px,-3px)}50%,92%{transform:translate(-3px,-3px)}}${DOTS(2.4)}`,
  watch: `${BLINK}${BREATHE}.eyes{animation:look 6s ${LOOP}}@keyframes look{0%,22%,52%,60%,92%,100%{transform:none}30%,44%{transform:translateX(-4px)}68%,84%{transform:translateX(4px)}}`,
  // Claude waits for the user: it leans on the edge twice, waits, and does so three times. Then it stands there with its arm up.
  knock:
    ".all{animation:lean 2.4s ease-in-out 3}@keyframes lean{0%,16%,34%,100%{transform:translateX(24px)}8%,24%{transform:translateX(28px)}}" +
    ".mark{animation:tap 2.4s linear 3}@keyframes tap{0%,6%,16%,22%,34%,100%{opacity:0}8%,12%,24%,28%{opacity:1}}",
  call:
    `${BLINK}.eyes{transform:translateX(4px)}${WAVE}` +
    `.all{animation:hop 3s ${LOOP}}@keyframes hop{0%,78%,100%{transform:none}89%{transform:translateY(-6px)}}`,
  alarm:
    `.all{animation:shake 1.6s ${LOOP}}@keyframes shake{0%,38%,100%{transform:none}6%,20%{transform:translateX(-2.5px)}13%,27%{transform:translateX(2.5px)}}${FLASH}`,
  work:
    STROLL +
    `.trunk{animation:bob .48s ${LOOP}}@keyframes bob{0%,100%{transform:none}50%{transform:translateY(1px)}}` +
    `.eyes{animation:scan 3s ${LOOP}}@keyframes scan{0%,100%{transform:translateX(-4px)}50%{transform:translateX(4px)}}` +
    DOTS(1.2),
  hop: HOP,
  dance:
    DANCE +
    ".mark{animation:note 1.2s linear infinite}.mark+.mark{animation-delay:-.6s}@keyframes note{0%{opacity:1;transform:translateY(4px)}100%{opacity:0;transform:translateY(-6px)}}",
  cheer: DANCE + SPARKLE,
};
// How long one thing stays on the folded line, and how much of that it takes to type itself in and to slide away, in seconds.
export const TURN = { stay: 5, typed: 0.8, gone: 0.25 };

// The motion of the folded line: one slide after the other, round and round. They all run from the start, each a turn behind
// the last, so only one shows. The first starts already typed, so that a drawing that is held at its first frame still reads. Where motion
// is not wanted, the first one stays.
export function turning(count: number): string {
  const rest = ".slide+.slide{opacity:0}";
  if (count < 2) return "";
  const all = count * TURN.stay;
  const at = (seconds: number) => `${((seconds / all) * 100).toFixed(3)}%`;
  const shown = "opacity:1;transform:none;clip-path:inset(-4px 0 -4px 0)";
  const frames =
    "@keyframes turn{0%{opacity:1;transform:none;clip-path:inset(-4px 100% -4px 0);animation-timing-function:steps(24)}" +
    `${at(TURN.typed)}{${shown}}` +
    `${at(TURN.stay - TURN.gone)}{${shown};animation-timing-function:steps(4)}` +
    `${at(TURN.stay)}{opacity:0;transform:translateY(-9px);clip-path:inset(-4px 0 -4px 0)}` +
    "100%{opacity:0;transform:translateY(-9px);clip-path:inset(-4px 0 -4px 0)}}";
  const delays = Array.from(
    { length: count },
    (_, n) =>
      `.slide-${n}{animation-delay:${(n === 0 ? 0 : n * TURN.stay - all) - TURN.typed}s}`,
  ).join("");
  return `<style>${rest}@media (prefers-reduced-motion:no-preference){.slide{animation:turn ${all}s linear infinite}${delays}${frames}}</style>`;
}

// The walk on the day track: from its place some steps to the right, past it to the left, and back, once in `period` seconds. It runs by
// the clock (`at`, in seconds), so a pane that is drawn again does not move it, and every full period it is at its place: who lets it rest
// then sees no jump. Where one side has less room it goes further to the other. In the moods left out it stands at its place: news, an
// alarm, sleep and Claude's own wait for the user hold it.
export const WALK = { period: 16, reach: 60, speed: 15 } as const;
export const WALKS: readonly Mood[] = ["think", "work", "watch", "happy", "call"];
// `isDog`: it turns its whole head with it, so it always looks ahead.
export function walking(toLeft: number, toRight: number, at = 0, isDog = false): string {
  const far = 2 * WALK.reach;
  const least = Math.max(0, Math.min(toLeft, WALK.reach));
  const right = Math.floor(Math.max(0, Math.min(toRight, far - least)));
  const left = Math.floor(Math.max(0, Math.min(toLeft, far - right)));
  const all = 2 * (left + right);
  if (all < 8) return "";
  const share = (px: number) => `${((px / all) * 100).toFixed(3)}%`;
  const turns = [right, 2 * right + left];
  const run = `${WALK.period}s linear -${(at % WALK.period).toFixed(2)}s infinite`;
  // It looks where it goes; a turn of the head takes four pixels of the way.
  const looks = (px: number, from: number) => `${share(Math.max(0, px - 2))}{transform:translateX(${from}px)}${share(Math.min(all, px + 2))}{transform:translateX(${-from}px)}`;
  // At half its size a foot covers GAIT pixels in half a beat.
  const beat = Math.min(1.2, (2 * GAIT * WALK.period) / all);
  return (
    `.walk{animation:walk ${run}}@keyframes walk{0%,100%{transform:none}${share(turns[0]!)}{transform:translateX(${right}px)}${share(turns[1]!)}{transform:translateX(${-left}px)}}` +
    (isDog ? `.eyes{transform:translateX(3px)}${turnsRound(`${run};animation-timing-function:step-end`, turns.map((px) => [(px! / all) * 100 - 1, (px! / all) * 100 + 1] as const))}` : "") +
    (isDog ? "" : `.eyes{animation:face ${run}}@keyframes face{0%,100%{transform:translateX(4px)}${looks(turns[0]!, 4)}${looks(turns[1]!, -4)}}`) +
    `.legs,.turn{animation:way ${run};animation-timing-function:step-end}@keyframes way{0%{transform:none}${share(turns[0]!)}{transform:scaleX(-1)}${share(turns[1]!)}{transform:none}}` +
    gait(beat)
  );
}

// With the whole line to itself the bot goes from end to end and back, and stops on its way for something small: it checks its phone or
// ticks off a tablet, peeks over the edge of the message box, waves, or sits down. While Claude is at work it neither sits nor peeks: that
// would say that nothing goes on. The stops are the same in every mood, so a change of mood does not move it. Seconds are full half
// beats of its feet, so that they are together where it stops.
export type Gesture = "phone" | "tablet" | "peek" | "rest" | "look";
const STOPS: readonly { at: number; stay: number; idle: Gesture; busy: Gesture }[] = [
  { at: 0.3, stay: 5.6, idle: "phone", busy: "phone" },
  { at: 0.7, stay: 4, idle: "peek", busy: "look" },
  { at: 1, stay: 5, idle: "rest", busy: "tablet" },
  { at: 0.6, stay: 6, idle: "tablet", busy: "tablet" },
  { at: 0.25, stay: 3, idle: "look", busy: "look" },
  { at: 0, stay: 4, idle: "rest", busy: "phone" },
];
// One way and the stop at its end: where, and from when to when.
function planOf(far: number) {
  let [time, x] = [0, 0];
  const ways = STOPS.map((stop) => {
    // Three pixels are half a beat.
    const to = Math.round((stop.at * Math.max(0, far)) / GAIT) * GAIT;
    const way = { ...stop, from: x, to: Math.min(to, Math.max(0, far)), leaves: time, stops: time + Math.abs(to - x) / WALK.speed };
    x = way.to;
    time = way.stops + stop.stay;
    return { ...way, ends: time };
  });
  return { ways, round: time };
}
// Where it is at a time of the clock: there it stands when its mood holds it.
export function strolled(far: number, at: number): number {
  const { ways, round } = planOf(far);
  const time = at % round;
  const way = ways.find((one) => time < one.ends) ?? ways[0]!;
  const done = way.stops > way.leaves ? Math.min(1, (time - way.leaves) / (way.stops - way.leaves)) : 1;
  return Math.round(way.from + (way.to - way.from) * done);
}
const BUSY: readonly Mood[] = ["think", "work"];
// `hasHands`: the dog has none, and sits or lies down where another holds something.
export function roaming(far: number, at: number, mood: Mood, hasHands = true): string {
  const { ways, round } = planOf(far);
  const run = `${round.toFixed(2)}s linear -${(at % round).toFixed(2)}s infinite`;
  type Point = readonly [time: number, css: string];
  const frames = (selector: string, name: string, points: Point[], timing = "") =>
    `${selector}{animation:${name} ${run}${timing ? `;animation-timing-function:${timing}` : ""}}` +
    `@keyframes ${name}{${points.map(([time, css]) => `${((Math.min(time, round) / round) * 100).toFixed(3)}%{${css}}`).join("")}}`;
  const stops = ways.map((way) => {
    const asked = BUSY.includes(mood) ? way.busy : way.idle;
    const kind: Gesture = hasHands ? asked : asked === "phone" ? "look" : asked === "tablet" ? (BUSY.includes(mood) ? "look" : "rest") : asked;
    return { ...way, kind };
  });
  const move = (x: number, y = 0) => `transform:translate(${x}px,${y}px)`;
  // A part that is as usual but in one gesture: `during` says how it goes from the gesture's start to its end.
  const only = (usual: string, kind: Gesture, during: (from: number, to: number) => Point[]): Point[] => [
    [0, usual],
    ...stops.filter((one) => one.kind === kind).flatMap((one): Point[] => [[one.stops, usual], ...during(one.stops, one.ends), [one.ends, usual]]),
    [round, usual],
  ];
  const shown = (kind: Gesture, after = 0.25, before = 0.25) =>
    only("opacity:0", kind, (from, to) => [[from + after, "opacity:0"], [from + after + 0.1, "opacity:1"], [to - before - 0.1, "opacity:1"], [to - before, "opacity:0"]]);
  const GAZE: Record<Exclude<Gesture, "peek">, string> = { phone: move(4, 2), tablet: move(0), rest: move(0), look: move(0, -3) };
  const gaze = stops.flatMap((one): Point[] => {
    const ahead = move(one.to < one.from && hasHands ? -4 : 4);
    const long = one.stops - one.leaves;
    const there: Point[] =
      one.kind === "peek"
        ? [[one.stops + 1.2, move(0)], [one.stops + 1.5, move(-4)], [one.stops + 2.1, move(-4)], [one.stops + 2.4, move(4)], [one.stops + 3, move(4)], [one.ends, move(0)]]
        : [[one.stops + 0.3, GAZE[one.kind]], [one.ends, GAZE[one.kind]]];
    return [...(long > 0.6 ? ([[one.leaves + 0.3, ahead], [one.stops, ahead]] as Point[]) : []), ...there];
  });
  const last = gaze[gaze.length - 1]![1];
  const back = ways.find((one) => one.to < one.from);
  const none = "transform:none";
  const beat = (2 * GAIT) / WALK.speed;
  // The dog sits to look up, and lies down to rest by way of sitting. It faces you as it turns round.
  const poses = () => {
    const shows = (name: string, usual: number, of: (one: (typeof stops)[number]) => [number, number][]) =>
      frames(`.pose-${name}`, `pose-${name}`, [[0, `opacity:${usual}`], ...stops.flatMap(of).map(([time, is]): Point => [time, `opacity:${is}`]), [round, `opacity:${usual}`]], "step-end");
    const turnsAt = [0, ...(back ? [back.leaves] : [])];
    return (
      shows("up", 1, (one) => (one.kind === "look" || one.kind === "rest" ? [[one.stops + 0.15, 0], [one.ends - 0.1, 1]] : [])) +
      shows("sit", 0, (one) => (one.kind === "look" ? [[one.stops + 0.15, 1], [one.ends - 0.1, 0]] : one.kind === "rest" ? [[one.stops + 0.15, 1], [one.stops + 0.8, 0], [one.ends - 0.6, 1], [one.ends - 0.1, 0]] : [])) +
      shows("lie", 0, (one) => (one.kind === "rest" ? [[one.stops + 0.8, 1], [one.ends - 0.6, 0]] : [])) +
      shows("head", 1, (one) => (one.kind === "rest" ? [[one.stops + 0.8, 0], [one.ends - 0.6, 1]] : [])) +
      turnsRound(`${run};animation-timing-function:step-end`, turnsAt.map((time) => [(time / round) * 100, ((time + 0.35) / round) * 100] as const))
    );
  };
  return (
    frames(".walk", "walk", [[0, move(0)], ...ways.flatMap((one): Point[] => [[one.stops, move(one.to)], [one.ends, move(one.to)]])]) +
    frames(".legs,.turn", "way", [[0, none], ...(back ? ([[back.leaves, "transform:scaleX(-1)"]] as Point[]) : []), [round, none]], "step-end") +
    // Its feet walk, or stand.
    frames(".going", "going", ways.flatMap((one): Point[] => [[one.leaves, "opacity:1"], [one.stops, "opacity:0"]]), "step-end") +
    frames(".stood", "stood", ways.flatMap((one): Point[] => [[one.leaves, "opacity:0"], [one.stops, "opacity:1"]]), "step-end") +
    gait(beat, (at % round) + beat / 4) +
    frames(".eyes", "gaze", [[0, last], ...gaze]) +
    // It sinks behind the message box, comes up as far as its eyes, looks round, and stands up again.
    frames(".all", "duck", only(none, "peek", (from, to) => [[from + 0.45, move(0, 64)], [from + 0.8, move(0, 64)], [from + 1.1, move(0, 17)], [to - 0.6, move(0, 17)]]), "ease-in-out") +
    (hasHands
      ? // It sits down on its feet.
        frames(".trunk", "sit", only(none, "rest", (from, to) => [[from + 0.5, move(0, 8)], [(from + to) / 2, move(0, 7)], [to - 0.5, move(0, 8)]]), "ease-in-out") +
        frames(".lid", "nap", only(none, "rest", (from, to) => [[from + 0.6, "transform:scaleY(.25)"], [to - 0.6, "transform:scaleY(.25)"]]))
      : poses()) +
    // Over the head, which the dog has on the other side on its way back; and gone before it sits up.
    frames(".doze", "doze", shown("rest", 1.2, hasHands ? 0.25 : 0.7)) +
    (hasHands || !back ? "" : frames(".doze-at", "doze-at", [[0, none], [back.leaves, move(-66)], [round, none]], "step-end")) +
    frames(".phone", "phone", shown("phone")) +
    frames(".tablet", "tablet", shown("tablet")) +
    [0, 1, 2].map((n) => frames(`.tick-${n}`, `tick-${n}`, only("opacity:0", "tablet", (from) => [[from + 1.2 + n * 1.1, "opacity:0"], [from + 1.3 + n * 1.1, "opacity:1"]]))).join("") +
    // A hand for the phone, both for the tablet, and a wave where something needs the user.
    frames(".arm", "hand", [
      [0, move(0)],
      ...stops.flatMap((one): Point[] => {
        const held = one.kind === "phone" ? move(0, -3) : one.kind === "tablet" ? move(-6, 7) : "";
        if (held) return [[one.stops, move(0)], [one.stops + 0.25, held], [one.ends - 0.25, held], [one.ends, move(0)]];
        if (one.kind !== "look" || mood !== "call") return [];
        return [[one.stops, move(0)], ...[0.3, 0.6, 0.9, 1.2, 1.5, 1.8].map((after, n): Point => [one.stops + after, move(0, n % 2 ? -3 : -11)]), [one.stops + 2.2, move(0)]];
      }),
      [round, move(0)],
    ]) +
    frames(".other", "hand-too", only(move(0), "tablet", (from, to) => [[from + 0.25, move(6, 7)], [to - 0.25, move(6, 7)]])) +
    ".lit{animation:lit 1.4s ease-in-out infinite}@keyframes lit{0%,100%{opacity:1}50%{opacity:.55}}"
  );
}

// Puts a move into a drawing; who asks for less motion sees it stand still.
export function moving(css: string): string {
  return `<style>.lid{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){${css}}</style>`;
}
