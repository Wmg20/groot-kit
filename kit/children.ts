import { bot, type Shape } from "./bot";
import { ICONS, pixels } from "./draw";
import type { Look } from "./looks";
import { moving, type Mood } from "./motion";

// The children of the bot: one for each agent at work. They are small versions of their parent, each in its own shade; the dog's are
// puppies. What a child does says how far its agent is.
export const TASKS = {
  reading: "Reading",
  searching: "Searching",
  building: "Building",
  testing: "Testing",
  queued: "Waiting",
  stuck: "Needs you",
  finished: "Finished",
  quiet: "No news",
  working: "Working", // its step is not known
} as const;
export type Task = keyof typeof TASKS;
export const taskOf = (said: string): Task => (said in TASKS ? (said as Task) : "working");

const rect = (x: number, y: number, w: number, t: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${t}" fill="${fill}"/>`;
const part = (name: string, inside: string) => `<g class="${name}">${inside}</g>`;
export const mix = (a: string, b: string, t: number) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
export const coatOf = (look: Look, n: number) =>
  [mix(look.orange, "#ffffff", 0.3), mix(look.orange, "#e0b040", 0.55), mix(look.orange, "#8a6a5a", 0.55), mix(look.orange, "#ffffff", 0.55), mix(look.orange, "#000000", 0.25), look.orange][n % 6]!;

// Several bots in one drawing: each has its own names for its parts and its moves.
export function scoped(svg: string, name: string): string {
  const moves = new Set([...svg.matchAll(/@keyframes ([\w-]+)/g)].map((one) => one[1]!));
  return svg
    .replace(/<style>([\s\S]*?)<\/style>/g, (_, css: string) => {
      let own = css.replace(/\.([a-z][\w-]*)(?=[^{}]*\{)/g, `.${name}$1`);
      for (const move of moves) own = own.replace(new RegExp(`(@keyframes |animation:)${move}(?![\\w-])`, "g"), `$1${name}${move}`);
      return `<style>${own}</style>`;
    })
    .replace(/class="([^"]+)"/g, (_, all: string) => `class="${all.split(" ").map((one) => name + one).join(" ")}"`);
}
// Its loops run by the clock, in seconds, so that a pane that is drawn again does not start them anew; what plays once is `age` seconds old.
export const onClock = (svg: string, clock: number, age: number) =>
  svg
    .replace(/animation:([\w-]+) ([\d.]+)s ([a-z-]+)(?: -([\d.]+)s)? infinite/g, (_, name: string, long: string, how: string, since = "0") => `animation:${name} ${long}s ${how} -${((clock + Number(since)) % Number(long)).toFixed(2)}s infinite`)
    .replace(/animation:([\w-]+) ([\d.]+)s ([a-z-]+) both/g, (_, name: string, long: string, how: string) => `animation:${name} ${long}s ${how} -${age.toFixed(2)}s both`);

// How long the ending of a child lasts, in seconds.
export const ENDING = 3.4;
const legsRun = (beat: number) => `.odd{animation:foot ${beat}s linear infinite}.even{animation:foot ${beat}s linear -${beat / 2}s infinite}@keyframes foot{0%,50%,100%{transform:none}25%{transform:translateY(-4px)}}`;
const wag = (beat: number) => `.tail{animation:wag ${beat}s ease-in-out infinite}@keyframes wag{0%,100%{transform:translateX(-2px)}50%{transform:translateX(3px)}}`;
const rise = (from: number, to: number) => `@keyframes rise{0%{opacity:0;transform:translateY(${from}px)}28%{opacity:1}100%{opacity:0;transform:translateY(${to}px)}}`;
const bits = (count: number, long: number) => Array.from({ length: count }, (_, k) => `.b${k}{animation:rise ${long}s ease-out -${((k * long) / count).toFixed(1)}s infinite}`).join("");
export const QUESTION = ["###", "..#", ".#.", "...", ".#."];
export const BUG = ["#.#.#", ".###.", "#####", ".###.", "#.#.#"];
const earthOf = (look: Look) => mix(look.back, look.orange, 0.6);

// Work whose step is not known is still work: a hammer on a block, or in the garden a can that waters a flower. `x` and `y` are where it is
// held, and `ground` is what the block and the flower stand on.
export type Place = "indoors" | "garden";
function labour(look: Look, place: Place, x: number, y: number, ground: number, isStill: boolean): { svg: string; css: string } {
  const ink = look.ink;
  if (place === "garden") {
    const can = rect(x, y, 14, 11, ink.id) + rect(x + 14, y + 3, 4, 3, ink.id) + rect(x + 17, y, 3, 4, ink.id) + rect(x + 3, y - 4, 9, 2, ink.id) + rect(x + 2, y - 4, 2, 4, ink.id) + rect(x + 11, y - 4, 2, 4, ink.id);
    const drops = isStill ? "" : [0, 1, 2].map((k) => part(`d${k}`, rect(x + 20 + k * 3, y + 7, 2, 4, ink.fresh))).join("");
    const flower = part("bloom", rect(x + 23, ground - 12, 2, 12, ink.go) + rect(x + 19, ground - 6, 4, 2, ink.go) + rect(x + 20, ground - 18, 8, 7, ink.bad) + rect(x + 22, ground - 16, 4, 3, ink.hold));
    return {
      svg: flower + part("can", can) + drops,
      css: `.can{transform-origin:${x}px ${y + 6}px;animation:pour 3.2s ease-in-out infinite}@keyframes pour{0%,10%,90%,100%{transform:none}25%,75%{transform:rotate(22deg)}}` +
        `.bloom{transform-origin:${x + 24}px ${ground}px;animation:grow 3.2s ease-in-out infinite}@keyframes grow{0%,30%,100%{transform:scaleY(.72)}75%,90%{transform:none}}` +
        [0, 1, 2].map((k) => `.d${k}{animation:drop${k} 3.2s linear infinite}@keyframes drop${k}{0%,${24 + k * 6}%{opacity:0;transform:none}${26 + k * 6}%{opacity:1}${42 + k * 6}%{opacity:1;transform:translateY(12px)}${43 + k * 6}%{opacity:0;transform:none}${50 + k * 6}%{opacity:1}${66 + k * 6}%{opacity:1;transform:translateY(12px)}${68 + k * 6}%,100%{opacity:0}}`).join(""),
    };
  }
  const block = rect(x + 6, ground - 9, 18, 9, ink.mute) + rect(x + 6, ground - 9, 18, 2, ink.strong);
  const hammer = rect(x, y - 14, 3, 18, look.orange) + rect(x - 5, y - 19, 13, 7, ink.strong);
  const sparks = isStill ? "" : [[-7, 0], [1, 1], [8, 2]].map(([, k]) => part(`d${k}`, rect(x + 14, ground - 13, 3, 3, ink.hold))).join("");
  return {
    svg: block + part("hammer", hammer) + sparks,
    css: `.hammer{transform-origin:${x + 1}px ${y + 3}px;animation:knock .9s ease-in infinite}@keyframes knock{0%,100%{transform:rotate(-14deg)}45%{transform:rotate(62deg)}55%{transform:rotate(56deg)}}` +
      [[-9, 0], [1, 1], [10, 2]].map(([far, k]) => `.d${k}{animation:spark${k} .9s linear infinite}@keyframes spark${k}{0%,44%{opacity:0;transform:none}47%{opacity:1}85%{opacity:1;transform:translate(${far}px,-13px)}95%,100%{opacity:0;transform:translate(${far}px,-14px)}}`).join(""),
  };
}

// A little bot, 64 by 40 like its parent, at its work. It may run `side` pixels to each side.
function little(look: Look, shape: Shape, coat: string, task: Task, side: number, isStill: boolean, where: Place): string {
  const mine: Look = { ...look, orange: coat };
  const ink = look.ink;
  const held = "<style>.arm{transform:translate(-6px,8px)}.other{transform:translate(6px,8px)}</style>";
  const none = "<style>.arm,.other{opacity:0}</style>";
  const draw = (mood: Mood, isWalking = false) => bot(mine, 0, 0, mood, { shape, isStill: true, isWalking });
  const sharp = (inside: string) => `<g shape-rendering="crispEdges">${inside}</g>`;
  const move = (css: string) => (isStill ? "" : moving(css));
  const hands = rect(8, 28, 6, 7, coat) + rect(50, 28, 6, 7, coat);
  const chase = (long: number, far: number) =>
    `.go{animation:chase ${long}s ease-in-out infinite}@keyframes chase{0%,100%{transform:translateX(${-far}px)}50%{transform:translateX(${far}px)}}` +
    `.eyes{animation:ahead ${long}s step-end infinite}@keyframes ahead{0%{transform:translateX(4px)}50%{transform:translateX(-4px)}}` +
    `.front{transform-origin:32px 0;animation:face ${long}s step-end infinite}@keyframes face{0%{transform:none}50%{transform:scaleX(-1)}}`;
  switch (task) {
    case "reading": {
      const isLight = parseInt(look.back.slice(1, 3), 16) > 128;
      const paper = isLight ? rect(11, 21, 42, 19, ink.mute) + rect(12, 22, 40, 17, "#ffffff") : rect(12, 22, 40, 18, ink.strong);
      const rows = [30, 22, 27].map((wide, k) => rect(16, 26 + k * 4, wide, 2, isLight ? ink.strong : look.back)).join("");
      return draw("watch") + held + sharp(paper + rows + part("now", rect(16, 26, 8, 2, look.orange)) + hands) +
        move(".eyes{animation:read 2.4s ease-in-out infinite}@keyframes read{0%,100%{transform:translateX(-3px)}80%{transform:translateX(3px)}}.now{animation:row 7.2s linear infinite}@keyframes row{0%,100%{transform:none}30%{transform:translateX(22px)}33.3%{transform:translateY(4px)}63%{transform:translate(14px,4px)}66.6%{transform:translateY(8px)}97%{transform:translate(19px,8px)}}");
    }
    case "building":
      return draw("watch") + held +
        sharp(part("l", rect(6, 30, 6, 7, coat)) + part("r", rect(52, 30, 6, 7, coat)) + rect(13, 22, 38, 15, ink.mute) + rect(15, 24, 34, 11, look.back) + rect(29, 27, 6, 5, ink.fresh) + rect(8, 37, 48, 3, ink.mute) +
          (isStill ? "" : [[14, 8], [29, 12], [44, 6]].map(([x, wide], k) => part(`b${k}`, rect(x!, -8, wide!, 3, ink.fresh))).join(""))) +
        move(`.l{animation:tap .5s ease-in-out infinite}.r{animation:tap .5s ease-in-out -.25s infinite}@keyframes tap{0%,100%{transform:none}50%{transform:translateY(-4px)}}${bits(3, 2.4)}${rise(8, -12)}`);
    case "searching": {
      const spade = rect(57, 4, 9, 3, ink.strong) + rect(60, 7, 3, 24, ink.strong) + rect(56, 30, 11, 10, ink.mute) + rect(55, 14, 9, 7, coat) + rect(54, 23, 9, 7, coat);
      const clods = isStill ? "" : [60, 66, 63].map((x, k) => part(`d${k}`, rect(x, 30, 4, 4, earthOf(look)))).join("");
      const fly = [[-34, 0], [-44, 1], [-24, 2]].map(([far, k]) => `.d${k}{animation:fly${k} 1.6s linear infinite}@keyframes fly${k}{0%,52%{opacity:0;transform:none}56%{opacity:1;transform:translate(${far! / 5}px,-26px)}72%{opacity:1;transform:translate(${far! / 1.6}px,${-44 - k! * 5}px)}96%{opacity:1;transform:translate(${far! * 1.9}px,2px)}100%{opacity:0;transform:translate(${far! * 1.9}px,4px)}}`).join("");
      return sharp(rect(-22, 34, 22, 6, earthOf(look)) + rect(-17, 29, 11, 5, earthOf(look))) + draw("watch") + none + sharp(part("spade", spade) + clods) +
        move(`.spade{transform-origin:61px 26px;animation:dig 1.6s ease-in-out infinite}@keyframes dig{0%,100%{transform:none}30%{transform:translateY(4px)}60%{transform:translate(2px,-12px) rotate(-38deg)}}.eyes{animation:down 1.6s ease-in-out infinite}@keyframes down{0%,100%{transform:translate(3px,2px)}60%{transform:translate(3px,-2px)}}${fly}`);
    }
    case "testing":
      return sharp(part("go", part("leap", draw("watch", true)) + part("front", part("bug", pixels(BUG, 74, 27, 2.6, ink.bad))))) +
        move(chase(3.6, Math.max(4, side - 10)) + legsRun(0.28) + ".leap{animation:leap .56s ease-in-out infinite}@keyframes leap{0%,100%{transform:none}50%{transform:translateY(-3px)}}.bug{animation:hop .45s ease-in-out infinite}@keyframes hop{0%,100%{transform:none}50%{transform:translateY(-6px)}}");
    case "queued": {
      const cup = rect(65, 13, 13, 12, ink.strong) + rect(78, 15, 4, 2, ink.strong) + rect(80, 17, 2, 4, ink.strong) + rect(78, 21, 4, 2, ink.strong) + rect(67, 13, 9, 3, ink.hold);
      const steam = isStill ? "" : [68, 73].map((x, k) => part(`b${k}`, rect(x, 4, 2, 6, ink.mute))).join("");
      return draw("watch") + sharp(part("cup", steam + cup)) +
        move(`.cup,.arm{animation:sip 5s ease-in-out infinite}@keyframes sip{0%,55%,100%{transform:none}68%,85%{transform:translate(-22px,2px)}}${bits(2, 2)}${rise(4, -8)}`);
    }
    case "stuck":
      return bot(mine, 0, 0, "call", { shape, isStill }) + sharp(part("ask", pixels(QUESTION, 70, -10, 4, ink.hold))) + move(".ask{animation:ask 1.2s ease-in-out infinite}@keyframes ask{0%,40%,100%{opacity:1}70%{opacity:.35}}");
    case "finished": {
      const box = part("box", rect(16, 20, 32, 18, ink.hold) + rect(29, 20, 6, 18, ink.strong));
      // Once: it carries its box to the parent, jumps for joy and runs off.
      return sharp(part("go", draw("happy", true)) + box) + held +
        move(legsRun(0.28) + `.go{animation:fetch ${ENDING}s ease-in-out both}@keyframes fetch{0%{transform:translateX(${side}px);opacity:1}30%{transform:none}38%{transform:translateY(-10px)}46%{transform:none}54%{transform:translateY(-10px)}62%{transform:none;opacity:1}100%{transform:translateX(${side + 36}px);opacity:0}}` +
          `.box{animation:give ${ENDING}s ease-in-out both}@keyframes give{0%{transform:translateX(${side}px);opacity:1}30%{transform:none}48%{transform:translate(-62px,-14px);opacity:1}62%,100%{transform:translate(-62px,-18px);opacity:0}}`);
    }
    case "quiet":
      return bot(mine, 0, 0, "sleep", { shape, isStill });
    case "working": {
      const { svg, css } = labour(look, where, 61, 18, 40, isStill);
      return draw("watch") + sharp(svg) + move(`.eyes{animation:mind 3.2s ease-in-out infinite}@keyframes mind{0%,100%{transform:translate(4px,0)}50%{transform:translate(4px,3px)}}` + css);
    }
  }
}

// A puppy, 50 by 36, looking to the right: a screen for a face, ears that hang, a tail.
function puppy(look: Look, coat: string, task: Task | "plain", side: number, isStill: boolean, where: Place = "indoors"): string {
  const ink = look.ink;
  const dark = mix(coat, look.back, 0.4);
  const isAsleep = task === "quiet";
  const isStuck = task === "stuck";
  const isDone = task === "finished";
  const lit = isStuck ? ink.hold : isDone ? ink.go : isAsleep ? ink.mute : ink.strong;
  const collar = isStuck ? ink.hold : isDone ? ink.go : isAsleep ? ink.ring : ink.fresh;
  const eyes = isAsleep ? rect(27, 10, 6, 2, lit) + rect(36, 10, 6, 2, lit)
    : isDone ? [28, 37].map((x) => rect(x, 7, 3, 3, lit) + rect(x - 2, 9, 2, 2, lit) + rect(x + 3, 9, 2, 2, lit)).join("")
    : part("lid", rect(28, 6, 3, 6, lit) + rect(37, 6, 3, 6, lit));
  const ears = isStuck ? rect(18, -5, 6, 8, dark) + rect(44, -5, 6, 8, dark) : rect(17, 1, 6, 12, dark) + rect(45, 1, 5, 10, dark);
  const head = part("head", rect(20, 0, 28, 20, coat) + rect(24, 4, 20, 12, look.back) + part("eyes", eyes) + (isAsleep ? "" : rect(33, 13, 3, 2, look.orange)) + ears);
  const legs = isAsleep ? "" : part("odd", rect(6, 27, 4, 9, coat) + rect(25, 27, 4, 9, coat)) + part("even", rect(12, 27, 4, 9, coat) + rect(31, 27, 4, 9, coat));
  const body = part("tail", rect(0, isAsleep ? 20 : 8, 4, 11, coat) + rect(0, isAsleep ? 24 : 16, 8, 4, coat)) + rect(3, 16, 30, 12, coat) + rect(10, 16, 9, 5, dark) + rect(22, 20, 14, 3, collar);
  const dog = part("dog", legs + body + head);
  const all = (more = "") => part("go", part("turn", dog + more));
  const chase = (long: number, far: number, beat: number) =>
    `.go{animation:chase ${long}s ease-in-out infinite}@keyframes chase{0%,100%{transform:translateX(${-far}px)}50%{transform:translateX(${far}px)}}.turn{transform-origin:25px 0;animation:face ${long}s step-end infinite}@keyframes face{0%{transform:none}50%{transform:scaleX(-1)}}` + legsRun(beat);
  const blink = isAsleep || isDone ? "" : ".lid{animation:lid 4.2s linear infinite}@keyframes lid{0%,94%,100%{transform:none}97%{transform:scaleY(.15)}}";
  const put = (svg: string, css: string) => `<g shape-rendering="crispEdges">${svg}</g>` + (isStill ? "" : moving(css + blink));
  switch (task) {
    case "reading": {
      const paper = rect(46, 18, 24, 18, ink.mute) + rect(47, 19, 22, 16, parseInt(look.back.slice(1, 3), 16) > 128 ? "#ffffff" : ink.strong) + rect(50, 22, 9, 6, look.orange) + rect(61, 22, 6, 2, ink.mute) + rect(61, 26, 6, 2, ink.mute) + rect(50, 30, 16, 2, ink.mute);
      return put(all() + paper, wag(0.8) + ".eyes{animation:read 2.2s ease-in-out infinite}@keyframes read{0%,100%{transform:translate(0,2px)}80%{transform:translate(4px,2px)}}.head{animation:nod 4.4s ease-in-out infinite}@keyframes nod{0%,100%{transform:translateY(2px)}50%{transform:translateY(5px)}}");
    }
    case "searching": {
      // Nose down, the earth flies out behind it.
      const heap = rect(-22, 32, 15, 4, earthOf(look)) + rect(-18, 28, 8, 4, earthOf(look));
      const clods = isStill ? "" : [0, 1, 2].map((k) => part(`d${k}`, rect(30, 30, 4, 4, earthOf(look)))).join("");
      return put(heap + clods + all(), wag(0.25) + legsRun(0.3) + ".dog{transform-origin:10px 30px;animation:dig .6s ease-in-out infinite}@keyframes dig{0%,100%{transform:rotate(7deg)}50%{transform:rotate(11deg)}}" +
        [0, 1, 2].map((k) => `.d${k}{animation:fly .9s linear -${(k * 0.3).toFixed(1)}s infinite}`).join("") + "@keyframes fly{0%{transform:none;opacity:1}35%{transform:translate(-26px,-22px)}65%{transform:translate(-40px,-18px)}95%{transform:translate(-50px,2px);opacity:1}100%{transform:translate(-50px,3px);opacity:0}}");
    }
    case "building": {
      const laptop = rect(47, 34, 25, 2, ink.mute) + rect(68, 17, 4, 18, ink.mute) + rect(66, 19, 2, 13, ink.fresh);
      const code = isStill ? "" : [8, 5, 7].map((wide, k) => part(`b${k}`, rect(56 + k * 5, 10, wide, 3, k === 1 ? ink.go : ink.fresh))).join("");
      return put(all() + laptop + code + part("paw2", rect(30, 25, 22, 4, dark)) + part("paw", rect(30, 23, 19, 4, coat)),
        wag(0.8) + `.paw,.paw2{transform-origin:31px 25px}.paw{animation:tap .4s ease-in-out infinite}.paw2{animation:tap .4s ease-in-out -.2s infinite}@keyframes tap{0%,100%{transform:rotate(14deg)}50%{transform:rotate(2deg)}}${bits(3, 2.1)}${rise(8, -14)}.eyes{transform:translate(3px,1px)}`);
    }
    case "testing":
      return put(all(part("bug", pixels(BUG, 57, 24, 2.4, ink.bad))), wag(0.25) + chase(3.6, Math.max(4, side - 8), 0.28) + ".bug{animation:hop .45s ease-in-out infinite}@keyframes hop{0%,100%{transform:none}50%{transform:translateY(-5px)}}.dog{animation:leap .56s ease-in-out infinite}@keyframes leap{0%,100%{transform:none}50%{transform:translateY(-3px)}}.eyes{transform:translate(3px,2px)}");
    case "queued":
      return put(all() + rect(48, 30, 22, 6, ink.mute) + rect(46, 28, 26, 3, ink.mute) + rect(49, 28, 20, 2, ink.id),
        wag(1.4) + ".head{animation:lap 4s ease-in-out infinite}@keyframes lap{0%,25%,75%,100%{transform:none}38%,44%,50%{transform:translate(7px,8px)}41%,47%,62%{transform:translate(7px,5px)}}");
    case "stuck":
      return put(all(part("paw", rect(33, 24, 12, 4, coat) + rect(42, 19, 5, 6, coat))) + part("ask", pixels(QUESTION, 54, -2, 3.4, ink.hold)),
        wag(0.3) + ".dog{animation:jump 1.2s ease-in-out infinite}@keyframes jump{0%,40%,100%{transform:none}20%{transform:translateY(-6px)}}.paw{animation:wave .5s ease-in-out infinite}@keyframes wave{0%,100%{transform:none}50%{transform:translateY(-6px)}}.ask{animation:ask 1.2s ease-in-out infinite}@keyframes ask{0%,40%,100%{opacity:1}70%{opacity:.35}}");
    case "finished": {
      const bone = rect(42, 18, 12, 4, ink.strong) + [[40, 16], [40, 20], [52, 16], [52, 20]].map(([x, y]) => rect(x!, y!, 4, 4, ink.strong)).join("");
      // Once: it fetches its bone to the parent, jumps for joy and runs off.
      return put(all() + part("bone", bone), wag(0.2) + legsRun(0.28) + `.turn{transform-origin:25px 0;animation:face ${ENDING}s step-end both}@keyframes face{0%{transform:scaleX(-1)}62%,100%{transform:none}}` +
        `.go{animation:fetch ${ENDING}s ease-in-out both}@keyframes fetch{0%{transform:translateX(${side}px);opacity:1}30%{transform:none}38%{transform:translateY(-9px)}46%{transform:none}54%{transform:translateY(-9px)}62%{transform:none;opacity:1}100%{transform:translateX(${side + 30}px);opacity:0}}` +
        `.bone{animation:give ${ENDING}s ease-in-out both}@keyframes give{0%{transform:translateX(${side - 44}px);opacity:1}30%{transform:translateX(-44px)}48%{transform:translate(-62px,-16px);opacity:1}62%,100%{transform:translate(-62px,-20px);opacity:0}}`);
    }
    case "quiet":
      return put(`<g transform="translate(0 8)">${all()}</g>` + part("zed", pixels(ICONS.sleep, 50, -4, 2.4, ink.mute)), ".zed{animation:zed 3.2s ease-in-out infinite}@keyframes zed{0%{opacity:0;transform:translateY(5px)}50%{opacity:1}100%{opacity:0;transform:translateY(-7px)}}");
    case "working": {
      // Held in its mouth.
      const { svg, css } = labour(look, where, 47, 14, 36, isStill);
      return put(all() + svg, wag(0.4) + css + ".eyes{transform:translate(3px,2px)}");
    }
    case "plain":
      return put(all(), "");
  }
}

// How large a child is beside a parent at three quarters, and its own size and middle.
export const sizeOf = (shape: Shape) => (shape === "dog" ? { scale: 0.62, tall: 36, middle: 25 } : { scale: 0.54, tall: 40, middle: 32 });
export type ChildOptions = { side?: number; isStill?: boolean; clock?: number; age?: number; where?: Place };
// At its work. `side`: how far it may run to each side, in its own pixels. `age`: for how many seconds it has been finished.
export function child(look: Look, shape: Shape, n: number, task: Task, { side = 0, isStill = false, clock = 0, age = 0, where = "indoors" }: ChildOptions = {}): string {
  const coat = coatOf(look, n);
  return onClock(shape === "dog" ? puppy(look, coat, task, side, isStill, where) : little(look, shape, coat, task, side, isStill, where), clock, age);
}
// Standing, with nothing in its hands: who draws it gives it its moves.
export const standing = (look: Look, shape: Shape, n: number): string =>
  shape === "dog" ? puppy(look, coatOf(look, n), "plain", 0, true) : bot({ ...look, orange: coatOf(look, n) }, 0, 0, "watch", { shape, isStill: true, isWalking: true });

// What it works with, where its hands are not in the picture: 16 by 16.
export function thing(look: Look, task: Task, x: number, y: number): string {
  const ink = look.ink;
  switch (task) {
    case "reading": return rect(x + 2, y, 13, 16, ink.strong) + [9, 6, 8].map((wide, k) => rect(x + 4, y + 3 + k * 4, wide, 2, look.back)).join("");
    case "building":
    case "working": return rect(x, y + 3, 17, 11, ink.mute) + rect(x + 2, y + 5, 13, 7, look.back) + rect(x + 5, y + 7, 7, 3, task === "building" ? ink.fresh : ink.mute) + rect(x - 2, y + 14, 21, 2, ink.mute);
    case "searching": return rect(x + 6, y - 4, 7, 3, ink.strong) + rect(x + 8, y - 1, 3, 9, ink.strong) + rect(x + 4, y + 7, 11, 9, ink.mute);
    case "testing": return pixels(BUG, x, y + 1, 3, ink.bad);
    case "queued": return rect(x, y + 4, 12, 11, ink.strong) + rect(x + 12, y + 6, 4, 2, ink.strong) + rect(x + 14, y + 8, 2, 3, ink.strong) + rect(x + 12, y + 11, 4, 2, ink.strong) + rect(x + 2, y + 4, 8, 3, ink.hold);
    case "stuck": return pixels(QUESTION, x + 1, y - 3, 4, ink.hold);
    case "finished": return pixels(ICONS.tick, x, y, 3, ink.go);
    case "quiet": return pixels(ICONS.sleep, x, y, 3, ink.mute);
  }
}
