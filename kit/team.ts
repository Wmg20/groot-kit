import { bot, type Shape } from "./bot";
import { BUG, coatOf, mix, onClock, QUESTION, scoped } from "./children";
import { clip, frame, measure, packed, pixels, text, wrap } from "./draw";
import type { Look } from "./looks";
import { moving } from "./motion";
import { BOSS, type Feel, type Item, type Play, timesOf } from "./plays";
import { BOLD, SIZE } from "./tokens";

// The team: agents that can be asked, each with a character of its own. What it wears and holds tells them apart; how it moves tells how it
// stands with it. An end says only that it has finished, never how it went: a plan may say no, and a review may find nothing.
export const CAST = {
  planner: { nature: "Orderly: a pencil behind its ear and a list for everything", rest: "ticks a line of its list", work: "writes its list, line by line", done: "lifts its board" },
  reviewer: { nature: "Careful: an eyeshade and a lens", rest: "looks left and right", work: "moves its lens over the page and marks a line", done: "lifts its report" },
  researcher: { nature: "Curious: an explorer's hat and a spade", rest: "peeks about and tips its hat", work: "digs", done: "lifts a lit bulb" },
  builder: { nature: "Cheerful: a hard hat and a hammer", rest: "taps with its hammer", work: "lays brick on brick", done: "has a flag on its wall" },
  tester: { nature: "Playful: a red headband and a net", rest: "keeps an eye on a bug", work: "swings its net at the bug", done: "lifts its net" },
} as const;
export type Member = keyof typeof CAST;
// `asked`: it was just pressed. `stuck`: it waits for the user. `done`: it has just finished.
export type Act = "rest" | "asked" | "work" | "stuck" | "done";
export type Mate = { id: Member; name: string; said: string; act: Act; age?: number };

const rect = (x: number, y: number, w: number, t: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${t}" fill="${fill}"/>`;
const part = (name: string, inside: string) => `<g class="${name}">${inside}</g>`;

// What it wears, over a head from 8 to 56 whose top is at 0.
function worn(look: Look, id: Member): string {
  const ink = look.ink;
  switch (id) {
    case "planner": return `<g transform="rotate(28 50 0)">${rect(48, -13, 5, 14, ink.hold) + rect(48, -16, 5, 3, ink.strong) + rect(48, 1, 5, 3, ink.bad)}</g>`;
    case "reviewer": return rect(8, -3, 48, 5, ink.go) + rect(30, 2, 32, 4, ink.go);
    case "researcher": return rect(2, -3, 60, 4, "#8a6a4a") + rect(16, -12, 32, 9, "#8a6a4a") + rect(16, -6, 32, 3, ink.strong);
    case "builder": return rect(4, -2, 56, 4, "#e8b43a") + rect(12, -9, 40, 7, "#e8b43a") + rect(28, -12, 8, 10, "#f4d27a");
    case "tester": return rect(8, -1, 48, 5, ink.bad) + part("tails", rect(0, 1, 8, 3, ink.bad) + rect(-3, 5, 8, 3, ink.bad));
  }
}

const list = (look: Look) => {
  const ink = look.ink;
  return rect(66, 10, 28, 30, ink.mute) + rect(68, 14, 24, 24, look.back) + rect(75, 7, 10, 6, ink.strong) +
    [0, 1, 2].map((n) => rect(70, 17 + n * 7, 5, 5, ink.ring) + part(`t${n}`, rect(70, 17 + n * 7, 5, 5, ink.go)) + part(`l${n}`, rect(78, 18 + n * 7, [11, 8, 10][n]!, 2, ink.text))).join("");
};
const page = (look: Look) => rect(66, 12, 26, 28, look.ink.strong) + [20, 14, 18, 12].map((wide, n) => rect(69, 16 + n * 6, wide, 2, look.back)).join("") + part("mark", rect(69, 27, 14, 4, look.ink.bad));
const lens = (look: Look) => part("lens", rect(70, 14, 14, 3, look.ink.fresh) + rect(70, 25, 14, 3, look.ink.fresh) + rect(67, 17, 3, 8, look.ink.fresh) + rect(84, 17, 3, 8, look.ink.fresh) + rect(85, 28, 4, 9, look.ink.mute));
const spade = (look: Look) => part("spade", rect(72, 6, 11, 3, look.ink.strong) + rect(76, 9, 3, 20, look.ink.strong) + rect(72, 27, 11, 11, look.ink.mute));
const soil = (look: Look) => rect(66, 36, 32, 4, "#8a6a4a") + rect(84, 32, 12, 4, "#8a6a4a");
const bulb = (look: Look) => rect(72, 6, 14, 14, look.ink.hold) + rect(75, 3, 8, 3, look.ink.hold) + rect(75, 20, 8, 5, look.ink.mute) + part("rays", rect(77, -5, 3, 5, look.ink.hold) + rect(64, 11, 5, 3, look.ink.hold) + rect(89, 11, 5, 3, look.ink.hold));
const hammer = (look: Look) => part("hammer", rect(64, 14, 3, 18, look.orange) + rect(59, 8, 13, 7, look.ink.strong));
const BRICKS = [[70, 33], [84, 33], [77, 26], [91, 26], [70, 19], [84, 19]] as const;
const wall = (look: Look, count = 6) => BRICKS.slice(0, count).map(([x, y], n) => part(`k${n}`, rect(x, y, n === 3 ? 6 : 13, 6, look.ink.bad))).join("");
const pennant = (look: Look) => rect(78, -4, 2, 23, look.ink.strong) + part("flag", rect(80, -4, 13, 8, look.ink.go));
const net = (look: Look) => part("net", rect(66, 10, 3, 28, look.orange) + rect(60, -2, 16, 3, look.ink.strong) + rect(60, 1, 3, 11, look.ink.strong) + rect(73, 1, 3, 11, look.ink.strong) + rect(63, 9, 10, 3, look.ink.mute));
const bug = (look: Look) => part("bug", pixels(BUG, 84, 27, 2.6, look.ink.bad));

// Each piece comes at its time in the round and stays to the end of it.
const inTurn = (name: string, count: number, long: number) =>
  Array.from({ length: count }, (_, n) => { const from = Math.round(((n + 0.7) / (count + 1)) * 100); return `.${name}${n}{animation:${name}in${n} ${long}s linear infinite}@keyframes ${name}in${n}{0%,${from}%{opacity:0}${from + 2}%,97%{opacity:1}100%{opacity:0}}`; }).join("");
const LOOKS_ROUND = ".eyes{animation:round 6s ease-in-out infinite}@keyframes round{0%,30%,100%{transform:none}38%,52%{transform:translateX(-5px)}62%,84%{transform:translateX(5px)}}";
const AHEAD = ".eyes{transform:translate(4px,2px)}";
const HOPS = ".who{animation:hops 1.1s ease-in-out both}@keyframes hops{0%,50%,100%{transform:none}25%,75%{transform:translateY(-8px)}}";
const JOY = ".who{animation:joy 1.8s ease-in-out both}@keyframes joy{0%,33%,66%,100%{transform:none}16%,50%,83%{transform:translateY(-6px)}}.held{animation:lift 1.8s ease-out both}@keyframes lift{0%{transform:none}30%,100%{transform:translateY(-9px)}}";

function scene(look: Look, one: Pick<Mate, "id" | "act">): { props: string; css: string } {
  const { id, act } = one;
  if (act === "asked" || act === "stuck") {
    const props = { planner: () => list(look), reviewer: () => page(look), researcher: () => soil(look) + spade(look), builder: () => hammer(look) + wall(look, 2), tester: () => net(look) + bug(look) }[id]();
    const none = ".mark,.t1,.t2{opacity:0}";
    return act === "asked" ? { props, css: none + HOPS } : { props: `<g opacity=".45">${props}</g>` + part("ask", pixels(QUESTION, 72, -14, 5, look.ink.hold)), css: `${none}.ask{animation:ask 1.2s ease-in-out infinite}@keyframes ask{0%,40%,100%{opacity:1}70%{opacity:.35}}` };
  }
  const isWork = act === "work";
  switch (id) {
    case "planner":
      if (act === "done") return { props: part("held", list(look)), css: JOY };
      return isWork
        ? { props: list(look) + part("pen", rect(90, 8, 4, 12, look.ink.hold) + rect(90, 20, 4, 3, look.ink.strong)), css: `${AHEAD}${inTurn("l", 3, 5)}${inTurn("t", 3, 5)}.pen{animation:pen 5s ease-in-out infinite}@keyframes pen{0%,8%{transform:translate(-14px,-4px)}20%{transform:translate(0,-4px)}28%{transform:translate(-14px,3px)}44%{transform:translate(-3px,3px)}52%{transform:translate(-14px,10px)}70%,85%{transform:translate(-1px,10px)}100%{transform:translate(-14px,-4px)}}` }
        : { props: list(look), css: ".t2{opacity:0}.t1{animation:tick 9s linear infinite}@keyframes tick{0%,55%{opacity:0}57%,96%{opacity:1}100%{opacity:0}}.eyes{animation:check 9s ease-in-out infinite}@keyframes check{0%,45%,75%,100%{transform:none}52%,68%{transform:translate(5px,2px)}}" };
    case "reviewer":
      if (act === "done") return { props: part("held", page(look)), css: `.mark{opacity:0}${JOY}` };
      return isWork
        ? { props: page(look) + lens(look), css: `${AHEAD}.lens{animation:slide 5s ease-in-out infinite}@keyframes slide{0%,100%{transform:translate(-3px,-5px)}22%{transform:translate(8px,-5px)}34%{transform:translate(-3px,5px)}50%,66%{transform:translate(3px,6px)}84%{transform:translate(8px,12px)}}.mark{animation:mark 5s linear infinite}@keyframes mark{0%,56%{opacity:0}60%,96%{opacity:.75}100%{opacity:0}}` }
        : { props: page(look) + lens(look), css: `.mark{opacity:0}.lens{transform:translate(8px,6px)}${LOOKS_ROUND}` };
    case "researcher":
      if (act === "done") return { props: part("held", bulb(look)), css: `${JOY}.rays{animation:rays 1.4s ease-in-out infinite}@keyframes rays{0%,100%{opacity:1}50%{opacity:.3}}` };
      return isWork
        ? { props: soil(look) + spade(look) + [0, 1, 2].map((n) => part(`d${n}`, rect(80, 30, 4, 4, "#8a6a4a"))).join(""), css: `${AHEAD}.spade{transform-origin:77px 26px;animation:dig 1.6s ease-in-out infinite}@keyframes dig{0%,100%{transform:none}30%{transform:translateY(5px)}60%{transform:translate(2px,-9px) rotate(28deg)}}${[14, 20, 9].map((far, n) => `.d${n}{animation:fly${n} 1.6s linear infinite}@keyframes fly${n}{0%,50%{opacity:0;transform:none}56%{opacity:1;transform:translate(${far / 3}px,-14px)}74%{opacity:1;transform:translate(${far / 1.5}px,${-20 - n * 4}px)}94%{opacity:1;transform:translate(${far}px,2px)}100%{opacity:0;transform:translate(${far}px,4px)}}`).join("")}` }
        : { props: soil(look) + spade(look), css: `${LOOKS_ROUND}.worn{animation:tip 6s ease-in-out infinite}@keyframes tip{0%,84%,100%{transform:none}90%,94%{transform:translateY(-5px)}}` };
    case "builder":
      if (act === "done") return { props: wall(look) + pennant(look), css: `${JOY}.flag{transform-origin:80px 0;animation:wave 1.2s ease-in-out infinite}@keyframes wave{0%,100%{transform:none}50%{transform:scaleX(.7)}}` };
      return isWork
        ? { props: wall(look) + hammer(look), css: `${AHEAD}${inTurn("k", 6, 6)}.hammer{transform-origin:65px 30px;animation:knock .75s ease-in infinite}@keyframes knock{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(30deg)}}` }
        : { props: wall(look, 2) + hammer(look), css: ".hammer{transform-origin:65px 30px;animation:tap 5s ease-in-out infinite}@keyframes tap{0%,60%,72%,84%,100%{transform:none}66%,78%{transform:rotate(24deg)}}" };
    case "tester":
      if (act === "done") return { props: part("held", net(look)), css: JOY };
      return isWork
        ? { props: net(look) + bug(look), css: `${AHEAD}.who{animation:lunge 1.8s ease-in-out infinite}@keyframes lunge{0%,30%,100%{transform:none}50%{transform:translate(5px,-5px)}65%{transform:translate(6px,0)}}.net{transform-origin:67px 36px;animation:swing 1.8s ease-in-out infinite}@keyframes swing{0%,30%,100%{transform:rotate(-12deg)}55%,68%{transform:rotate(48deg)}}.bug{animation:flee 1.8s ease-in-out infinite}@keyframes flee{0%,42%,100%{transform:none}55%{transform:translate(8px,-20px)}72%{transform:translate(10px,0)}}` }
        : { props: net(look) + bug(look), css: ".bug{animation:crawl 5s steps(8) infinite}@keyframes crawl{0%,100%{transform:none}50%{transform:translateX(9px)}}.eyes{animation:follow 5s ease-in-out infinite}@keyframes follow{0%,100%{transform:translate(3px,2px)}50%{transform:translate(7px,2px)}}" };
  }
}

// How it feels, on its face and beside it.
const FACES = { calm: "watch", happy: "happy", proud: "happy", smug: "watch", worried: "watch", surprised: "watch", sorry: "alarm", tired: "tired" } as const;
function markOf(look: Look, feels: Feel): string {
  const ink = look.ink;
  switch (feels) {
    case "proud": return rect(-6, -8, 2, 8, ink.hold) + rect(-9, -5, 8, 2, ink.hold);
    case "smug": return rect(38, 5, 12, 3, ink.strong);
    case "worried": case "sorry": return rect(-5, 0, 4, 4, ink.fresh) + rect(-6, 4, 6, 5, ink.fresh);
    case "surprised": return rect(-7, -9, 4, 9, ink.hold) + rect(-7, 2, 4, 4, ink.hold);
    default: return "";
  }
}
// What goes from hand to hand, held over the head.
function itemOf(look: Look, item: Item): string {
  const ink = look.ink;
  switch (item) {
    case "list": return rect(22, -34, 20, 18, ink.mute) + rect(24, -32, 16, 14, look.back) + [0, 1, 2].map((n) => rect(26, -30 + n * 4, 12 - n * 2, 2, ink.go)).join("");
    case "page": return rect(22, -34, 20, 18, ink.strong) + [0, 1, 2].map((n) => rect(25, -31 + n * 4, 14 - n * 3, 2, look.back)).join("");
    case "bulb": return rect(25, -36, 14, 13, ink.hold) + rect(28, -23, 8, 5, ink.mute);
    case "brick": return rect(17, -28, 30, 11, ink.bad) + rect(17, -28, 30, 2, ink.hold);
    case "bug": return pixels(BUG, 24, -33, 3.2, ink.bad);
  }
}

// One of them, `wide` pixels wide and MATE_TALL high. `n` is its place in the team, for its shade.
export const MATE_TALL = 33;
export function mate(look: Look, shape: Shape, n: number, one: Pick<Mate, "id" | "act" | "age">, wide: number, { isStill = false, clock = 0, only, gaze = 0, feels, holds = "" }: { isStill?: boolean; clock?: number; only?: "who" | "place"; gaze?: number; feels?: Feel; holds?: string } = {}): string {
  const mine: Look = { ...look, orange: coatOf(look, n) };
  const { props, css } = scene(mine, one);
  // The dog looks from the side: its head is smaller and further right.
  const hat = part("worn", shape === "dog" ? `<g transform="translate(26 3) scale(.56)">${worn(mine, one.id)}</g>` : worn(mine, one.id));
  const mood = feels ? FACES[feels] : one.act === "done" || one.act === "asked" ? "happy" : one.act === "stuck" ? "call" : "watch";
  const who = part("who", bot(mine, 0, 0, mood, { shape, isStill: true, isWalking: one.act !== "stuck" }) + hat + (feels ? markOf(look, feels) : "") + holds);
  // Someone speaks: it looks that way.
  const looks = gaze ? `.eyes{animation:none;transform:translateX(${gaze * 5}px)}` : "";
  // Held still it keeps what the pose hides or shows, without the moves.
  const still = `<style>${css.replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})*\}/g, "").replace(/animation:[^;}]*;?/g, "")}</style>`;
  // No larger than the children of the bot.
  const scale = 0.5;
  const svg = `<g shape-rendering="crispEdges" transform="translate(${(wide / 2 - 49 * scale).toFixed(1)} 12) scale(${scale})">${only === "who" ? "" : props}${only === "place" ? "" : who}</g>${isStill ? still : moving(css + looks)}`;
  return onClock(svg, clock, one.age ?? 0);
}

// ---- The workshop: the team in one room, each at its own place. A lamp hangs over every place, and it is the lamp that says from afar how
// it stands there: dark at rest, lit at work, in the colour of what asks for the user, and of what has just ended.
const [CEILING, FLOOR, PLACE] = [14, 74, 66];
const LAMPS = { rest: undefined, asked: "strong", work: "fresh", stuck: "hold", done: "go" } as const;
const INKS = { rest: "mute", asked: "text", work: "fresh", stuck: "hold", done: "go" } as const;

// What hangs behind each, faint: it belongs to the room. From its left edge, over the head of who stands there.
function wallOf(id: Member, dim: string, dimmer: string): string {
  switch (id) {
    case "planner": return rect(0, 0, 9, 9, dim) + rect(12, 3, 9, 9, dimmer) + rect(2, 12, 9, 9, dimmer) + rect(3, 3, 4, 1, dimmer) + rect(3, 5, 3, 1, dimmer);
    case "reviewer": return rect(0, 12, 22, 2, dim) + [[1, 9], [5, 11], [9, 8], [13, 10], [17, 9]].map(([x, tall], n) => rect(x!, 12 - tall!, 3, tall!, n % 2 ? dimmer : dim)).join("");
    case "researcher": return rect(0, 0, 22, 16, dimmer) + [[3, 11], [6, 9], [9, 10], [12, 7]].map(([x, y]) => rect(x!, y!, 2, 1, dim)).join("") + pixels(["#.#", ".#.", "#.#"], 15, 3, 1.4, dim);
    case "builder": return rect(0, 2, 22, 2, dim) + rect(4, 4, 1, 7, dimmer) + rect(2, 11, 5, 2, dim) + rect(14, 4, 1, 4, dimmer) + rect(11, 8, 7, 5, dim) + rect(13, 10, 3, 1, dimmer);
    case "tester": return rect(0, 14, 22, 2, dim) + rect(3, 5, 2, 4, dim) + rect(1, 9, 6, 5, dimmer) + rect(11, 3, 2, 11, dim) + rect(16, 7, 5, 7, dimmer) + rect(17, 5, 3, 2, dim);
  }
}

// A play on top of the rooms: who walks, what is handed over, and each line in its bubble at its time. It runs once, by its age.
function performed(look: Look, shape: Shape, mates: readonly Mate[], width: number, play: Play, age: number, clock: number): string {
  const { ink } = look;
  const { row, wide } = across(mates.length, width);
  const times = timesOf(play);
  const at = (seconds: number) => `${Math.max(0, Math.min(100, (seconds / times.ends) * 100)).toFixed(1)}%`;
  const runs = `${times.ends.toFixed(2)}s linear -${age.toFixed(2)}s both`;
  const placed = (id: string | undefined) => { const n = mates.findIndex((one) => one.id === id); return { n, x: (n % row) * wide, y: Math.floor(n / row) * ROW }; };
  const [from, to] = [placed(play.walker), placed(play.to)];
  // In a narrow panel the two may be on different floors: then they call to each other.
  const walks = play.walker !== undefined && to.n >= 0 && from.n >= 0 && from.y === to.y;
  const side = Math.sign(to.x - from.x);
  const far = walks ? Math.round(to.x - from.x - side * Math.min(44, wide * 0.47)) : 0;
  const swap = (times.arrives + times.goes) / 2;
  const steps = (isOdd: boolean) => [[times.leaves, times.arrives], [times.goes, times.ends]].flatMap(([start, end]) => Array.from({ length: 11 }, (_, k) => `${at(start! + ((end! - start!) * k) / 11)}{transform:${k % 2 === Number(isOdd) ? "translateY(-4px)" : "none"}}`)).join("");
  let css = "";
  let svg = "";
  // Whose moves are changed for the play: its classes, as the workshop names them.
  const own = (n: number, part: string) => `.${"abcdefgh"[n % 8]}-${part}`;
  // Groot comes in from the nearer end, and stands on the left of whom he visits, or on the right of the first.
  const isLeft = to.x > 0;
  const bossAt = to.x + wide / 2 - 8 + (isLeft ? -39 : 42);
  if (play.boss && to.n >= 0) {
    const start = to.x + wide / 2 < width / 2 ? -30 : width + 30;
    const last = [...play.lines].reverse().find((line) => line.who === BOSS)!;
    const mood = FACES[last.feels];
    const things = play.boss === "coffee"
      ? rect(66, 14, 12, 12, ink.strong) + rect(78, 17, 4, 6, ink.strong) + rect(68, 14, 8, 2, "#8a6a4a") + part("steam", rect(69, 6, 2, 5, ink.mute) + rect(73, 3, 2, 5, ink.mute))
      : part("mallet", rect(66, -8, 4, 32, "#8a6a4a") + rect(57, -18, 22, 13, ink.bad) + rect(57, -18, 3, 13, ink.hold) + rect(76, -18, 3, 13, ink.hold));
    // What he holds is on the side of whom he visits.
    const held = isLeft ? things : `<g transform="translate(64 0) scale(-1 1)">${things}</g>`;
    const body = bot(look, 0, 0, mood, { shape, isStill: true, isWalking: true });
    const turned = shape === "dog" && !isLeft ? `<g transform="translate(64 0) scale(-1 1)">${body}</g>` : body;
    const boss = scoped(part("who", turned) + markOf(look, last.feels) + held + moving(`.mallet{transform-origin:68px 24px;animation:blow ${runs}}@keyframes blow{0%,${at(times.arrives + 0.1)}{transform:none}${at(times.arrives + 0.4)}{transform:rotate(-35deg)}${at(times.arrives + 0.55)}{transform:rotate(75deg)}${at(times.arrives + 0.9)},100%{transform:none}}.eyes{transform:translateX(${isLeft ? 4 : -4}px)}`), "z-");
    svg += `<g shape-rendering="crispEdges" transform="translate(0 ${to.y + FLOOR - 26})"><g class="pboss" opacity="0"><g transform="translate(-21 0) scale(.65)">${boss}</g></g></g>`;
    css += `.pboss{animation:pboss ${runs}}@keyframes pboss{0%,${at(times.leaves)}{opacity:1;transform:translateX(${start}px)}${at(times.arrives)},${at(times.goes)}{opacity:1;transform:translateX(${bossAt.toFixed(1)}px)}100%{opacity:1;transform:translateX(${start}px)}}`;
    css += `.z-odd{animation:podd ${runs}}@keyframes podd{0%{transform:none}${steps(true)}100%{transform:none}}.z-even{animation:peven ${runs}}@keyframes peven{0%{transform:none}${steps(false)}100%{transform:none}}`;
    if (play.boss === "hammer") {
      const hit = times.arrives + 0.55;
      css += `${own(to.n, "who")}{transform-box:fill-box;transform-origin:50% 100%;animation:pflat ${runs}}@keyframes pflat{0%,${at(hit - 0.05)}{transform:none}${at(hit + 0.05)},${at(hit + 0.35)}{transform:scale(1.15,.55)}${at(hit + 0.5)}{transform:scale(.95,1.1)}${at(hit + 0.65)},100%{transform:none}}`;
      svg += [-16, 0, 16].map((far, k) => `<g class="pstar${k}" opacity="0">${pixels([".#.", "###", ".#."], Math.round(to.x + wide / 2 - 11 + far), to.y + FLOOR - 32 - (k % 2) * 5, 2, ink.hold)}</g>`).join("");
      css += [0, 1, 2].map((k) => `.pstar${k}{animation:pstar ${runs}}`).join("") + `@keyframes pstar{0%,${at(hit)}{opacity:0}${at(hit + 0.05)},${at(hit + 0.6)}{opacity:1}${at(hit + 0.7)},100%{opacity:0}}`;
    }
  }
  if (play.extra === "joy") css += `${mates.map((_, n) => own(n, "who")).join(",")},.z-who{animation:pjoy .7s ease-in-out infinite}@keyframes pjoy{0%,100%{transform:none}50%{transform:translateY(-9px)}}`;
  if (play.extra === "chess" && walks) {
    const [x, y] = [Math.round(to.x + wide / 2 - 8 - (side * Math.min(44, wide * 0.47)) / 2) - 6, to.y + FLOOR];
    svg += `<g class="pchess" opacity="0">${rect(x, y - 11, 12, 3, ink.strong) + [0, 4, 8].map((k) => rect(x + k, y - 11, 2, 3, ink.mute)).join("") + rect(x + 5, y - 8, 2, 8, "#8a6a4a") + rect(x + 1, y - 16, 2, 5, ink.hold) + rect(x + 9, y - 15, 2, 4, ink.fresh)}</g>`;
    css += `.pchess{animation:pchess ${runs}}@keyframes pchess{0%,${at(times.arrives - 0.1)}{opacity:0}${at(times.arrives)},${at(times.goes)}{opacity:1}${at(times.goes + 0.1)},100%{opacity:0}}`;
  }
  // The bug runs ahead, is caught at the end of the way, and is carried home.
  const isChase = play.extra === "chase" && walks;
  if (isChase) {
    const home = Math.round(from.x + wide / 2 + 14);
    svg += `<g class="pbug" opacity="0">${pixels(BUG, home, from.y + FLOOR - 9, 1.7, ink.bad)}</g>`;
    css += `${own(from.n, "bug")}{animation:none;opacity:0}.pbug{animation:pbug ${runs}}@keyframes pbug{0%{opacity:1;transform:none}${at(times.arrives - 0.3)},${at(swap)}{opacity:1;transform:translateX(${Math.round(to.x - from.x - 26 - side * 12)}px)}${at(swap + 0.05)},100%{opacity:0;transform:translateX(${Math.round(to.x - from.x - 26 - side * 12)}px)}}`;
  }
  if (play.walker && from.n >= 0) {
    const last = [...play.lines].reverse().find((line) => line.who === play.walker);
    const item = play.item && walks ? part("item", itemOf(look, play.item)) : "";
    const who = scoped(mate(look, shape, from.n, { id: play.walker, act: "rest" }, wide, { only: "who", clock, feels: last?.feels, gaze: side, holds: item }), "w-");
    svg += `<g transform="translate(${from.x.toFixed(1)} ${from.y + FLOOR - 32})"><g class="pgo"><g class="pface">${who}</g></g></g>`;
    css += `.pgo{animation:pgo ${runs}}@keyframes pgo{0%,${at(times.leaves)}{transform:none}${at(times.arrives)},${at(times.goes)}{transform:translateX(${far}px)}100%{transform:none}}`;
    if (walks) css += `.w-odd{animation:podd ${runs}}@keyframes podd{0%{transform:none}${steps(true)}100%{transform:none}}.w-even{animation:peven ${runs}}@keyframes peven{0%{transform:none}${steps(false)}100%{transform:none}}`;
    // From the side it turns to where it goes.
    if (walks && shape === "dog") css += `.pface{transform-origin:${(wide / 2 - 8).toFixed(1)}px 0;animation:pface ${times.ends.toFixed(2)}s step-end -${age.toFixed(2)}s both}@keyframes pface{0%{transform:none}${at(times.leaves)}{transform:scaleX(${side})}${at(times.goes)}{transform:scaleX(${-side})}100%{transform:none}}`;
    if (item && isChase) css += `.w-item{animation:pgive ${runs}}@keyframes pgive{0%,${at(swap)}{opacity:0}${at(swap + 0.05)},100%{opacity:1}}`;
    else if (item) {
      const taken = `<g shape-rendering="crispEdges" transform="translate(${(to.x + wide / 2 - 24.5).toFixed(1)} ${to.y + FLOOR - 20}) scale(.5)">${itemOf(look, play.item!)}</g>`;
      svg += `<g class="ptaken" opacity="0">${taken}</g>`;
      css += `.w-item{animation:pgive ${runs}}@keyframes pgive{0%,${at(swap)}{opacity:1}${at(swap + 0.05)},100%{opacity:0}}.ptaken{animation:ptake ${runs}}@keyframes ptake{0%,${at(swap)}{opacity:0}${at(swap + 0.05)},100%{opacity:1}}`;
    }
  }
  if (play.isSmoking) {
    const one = placed(play.lines[0]!.who);
    svg += [0, 1, 2].map((k) => `<g class="ppuff${k}" opacity="0">${rect(Math.round(one.x + wide / 2 - 14 + k * 8), one.y + FLOOR - 26, 7, 7, ink.mute)}</g>`).join("");
    css += [0, 1, 2].map((k) => `.ppuff${k}{animation:ppuff${k} ${runs}}@keyframes ppuff${k}{0%{opacity:.9;transform:none}${at(1.6 + k * 0.3)},100%{opacity:0;transform:translate(${(k - 1) * 9}px,-34px)}}`).join("");
  }
  play.lines.forEach((line, n) => {
    const [starts, ends] = times.lines[n]!;
    const one = placed(line.who === BOSS ? play.to : line.who);
    const isAway = walks && line.who === play.walker && starts >= times.arrives;
    const mouth = line.who === BOSS ? bossAt : one.x + wide / 2 - 8 + (isAway ? far : 0);
    const rows = wrap(line.says, Math.min(190, width - 20), SIZE.small, 2);
    const long = Math.ceil(Math.max(...rows.map((words) => measure(words, SIZE.small)))) + 14;
    const tall = rows.length * 13 + 6;
    const left = Math.round(Math.max(2, Math.min(width - long - 2, mouth - long / 2)));
    // Over what is carried, if something is.
    const top = one.y + Math.max(1, FLOOR - (play.item ? 44 : 36) - tall);
    const tail = Math.round(Math.max(left + 4, Math.min(left + long - 8, mouth - 2)));
    svg += `<g class="psay${n}" opacity="0"><g shape-rendering="crispEdges">${rect(left + 2, top, long - 4, tall, ink.strong) + rect(left, top + 2, long, tall - 4, ink.strong) + rect(tail, top + tall, 4, 2, ink.strong) + rect(tail, top + tall + 2, 2, 2, ink.strong)}</g>${rows.map((words, k) => text(left + 7, top + 13 + k * 13, words, SIZE.small, look.back)).join("")}</g>`;
    css += `.psay${n}{animation:psay${n} ${runs}}@keyframes psay${n}{0%,${at(starts)}{opacity:0;transform:translateY(4px)}${at(starts + 0.15)},${at(ends)}{opacity:1;transform:none}${at(ends + 0.1)},100%{opacity:0;transform:none}}`;
  });
  return svg + moving(css);
}

export type Room = { source: string; height: number; alt: string };
// How wide the place of each is, for who lays the presses over them.
export const placeOf = (count: number, width: number) => across(count, width).wide;
// How many stand in one row, and how wide the place of each is.
const across = (count: number, width: number) => { const row = Math.max(1, Math.min(count, Math.floor(width / PLACE))); return { row, wide: width / row }; };
const ROW = 110;
export function workshop(look: Look, shape: Shape, mates: readonly Mate[], width: number, { isStill = false, isResting = false, clock = 0, play, age = 0 }: { isStill?: boolean; isResting?: boolean; clock?: number; play?: Play; age?: number } = {}): Room {
  const { ink } = look;
  const { row, wide } = across(mates.length, width);
  const rows = Math.ceil(mates.length / row);
  const [wall, dim, dimmer] = [mix(look.back, ink.mute, 0.07), mix(look.back, ink.mute, 0.38), mix(look.back, ink.mute, 0.22)];
  const room = Array.from({ length: rows }, (_, at) => {
    const top = at * ROW;
    return rect(0, top, width, FLOOR, wall) + rect(0, top, width, 2, dimmer) + rect(0, top + FLOOR, width, 3, dim) +
      Array.from({ length: Math.ceil(width / 24) }, (_, n) => rect(n * 24 + (n % 2) * 6, top + FLOOR + 3, 12, 1, dimmer)).join("");
  }).join("");
  // While something waits for the user, or nothing may move, no play is given; and none is that is over.
  const stuck = mates.findIndex((one) => one.act === "stuck");
  const given = play && !isStill && stuck < 0 && age < timesOf(play).ends && [play.to, ...play.lines.map((line) => line.who)].every((id) => !id || id === BOSS || mates.some((one) => one.id === id)) ? play : undefined;
  const stage = given && performed(look, shape, mates, width, given, age, clock);
  // Who has no part looks to who has the word, or to who needs the user.
  const watched = stuck >= 0 ? stuck : given ? mates.findIndex((one) => one.id === (given.to ?? given.lines[0]!.who)) : -1;
  const places = mates.map((one, n) => {
    const [x, y] = [Math.round((n % row) * wide), Math.floor(n / row) * ROW];
    const middle = Math.round(wide / 2);
    const lamp = LAMPS[one.act];
    const light = lamp && ink[lamp];
    // Its light falls in steps, as everything here is made of squares.
    const beam = light ? [[0, 0.23], [10, 0.17], [20, 0.12]].map(([from, much]) => `<path fill="${light}" fill-opacity="${much}" d="${Array.from({ length: from === 20 ? 9 : 10 }, (_, k) => from! + k).map((k) => `M${middle - 4 - k} ${CEILING + 2 + k * 2}h${8 + k * 2}v2h-${8 + k * 2}z`).join("")}"/>`).join("") + `<rect x="${middle - 32}" y="${FLOOR}" width="64" height="3" fill="${light}" fill-opacity=".5"/>` : "";
    const shade = rect(middle - 1, 2, 2, 6, dim) + rect(middle - 4, 8, 8, 3, light ? ink.mute : dim) + rect(middle - 8, 11, 16, 3, light ? ink.mute : dim) + rect(middle - 4, 14, 8, 2, light ?? dimmer);
    // The wall to the next place has a door.
    const edge = n % row > 0 ? rect(0, 2, 1, FLOOR - 40, dimmer) + rect(-3, FLOOR - 40, 7, 2, dim) + rect(-3, FLOOR - 38, 1, 38, dimmer) + rect(3, FLOOR - 38, 1, 38, dimmer) : "";
    const label = (at: number, words: string, fill: string, extra = "") => text(middle, at, clip(words, wide - 2, SIZE.small), SIZE.small, fill, `text-anchor="middle" ${extra}`);
    const who = scoped(mate(look, shape, n, one, wide, {
      isStill: isStill || (isResting && one.act === "rest" && watched < 0),
      clock,
      only: given?.walker === one.id ? "place" : undefined,
      feels: given?.lines.find((line) => line.who === one.id)?.feels,
      gaze: watched < 0 || watched === n || Math.floor(watched / row) !== Math.floor(n / row) ? 0 : Math.sign(watched - n),
    }), `${"abcdefgh"[n % 8]}-`);
    return `<g transform="translate(${x} ${y})"><g shape-rendering="crispEdges">${edge}<g transform="translate(${middle - 30} 18)">${wallOf(one.id, dim, dimmer)}</g>${beam}${shade}</g>` +
      `<g transform="translate(0 ${FLOOR - 32})">${who}</g>${label(FLOOR + 17, one.name, one.act === "rest" ? ink.text : ink.strong, BOLD)}${label(FLOOR + 28, one.said, ink[INKS[one.act]])}</g>`;
  }).join("");
  const height = rows * ROW - 5;
  return { source: frame(width, height, packed(room + places + (stage ?? ""))), height, alt: [...mates.map((one) => `${one.name}: ${one.said}`), ...(given?.lines ?? []).map((line) => `${mates.find((one) => one.id === line.who)?.name ?? "Groot"} says "${line.says}"`)].join(". ") };
}
// Who stands where it was pressed.
export function mateAt(mates: readonly Mate[], width: number, x: number, y: number): Member | undefined {
  const { row, wide } = across(mates.length, width);
  return mates[Math.floor(y / ROW) * row + Math.min(row - 1, Math.floor(x / wide))]?.id;
}
