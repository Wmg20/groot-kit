// How a kit behaves: how much it shows, how close things stand, and which effect goes with which moment. Give `createKit` any part of
// a Style; the rest stays as it is here. Try new ideas in lab.ts, not here.

// How much a list shows of each thing. `collapsed` is for a section: its name, its count and what is new.
export const VIEWS = ["expanded", "compact", "minimal"] as const;
export type View = (typeof VIEWS)[number];

// How close things stand, as a share of SPACE.
export const DENSITY = { airy: 1.35, cosy: 1, tight: 0.6 } as const;
export type Density = keyof typeof DENSITY;

// The effects. `from` is where one starts, and it ends at rest. VS Code may hold a drawing at its first frame, so every start can be
// read: nothing begins hidden, and nothing moves further than the few pixels a drawing has to spare, or its edge would cut it. `times` for what repeats; it always comes to rest, but for `load`.
type Effect = { frames: string; ms: number; times?: number | "infinite"; isHard?: boolean };
export const EFFECTS = {
  // A thing is new on a list, or moved to another.
  enter: {
    slide: { frames: "from{opacity:.4;transform:translateX(-5px)}", ms: 360 },
    rise: { frames: "from{opacity:.4;transform:translateY(3px)}", ms: 300 },
    blink: { frames: "0%,50%{opacity:.4}25%,75%{opacity:1}", ms: 800, isHard: true },
  },
  // What opens under a row or a section; its parts follow each other.
  open: {
    rise: { frames: "from{opacity:.4;transform:translateY(3px)}", ms: 220 },
    slide: { frames: "from{opacity:.4;transform:translateX(4px)}", ms: 220 },
    fade: { frames: "from{opacity:.4}", ms: 260 },
  },
  // The colour behind something that changed. It ends as nothing.
  change: {
    glow: { frames: "from{opacity:.3}to{opacity:0}", ms: 2400 },
    sweep: { frames: "from{opacity:.3;transform:none}to{opacity:.3;transform:scaleX(0)}", ms: 1400 },
  },
  // The blocks that filled up since the last time.
  status: {
    fill: { frames: "from{opacity:.4;transform:scale(.4)}", ms: 500 },
    blink: { frames: "0%,50%{opacity:.3}25%,75%{opacity:1}", ms: 1000, isHard: true },
  },
  // How many are new.
  badge: {
    hop: { frames: "0%{transform:none}30%{transform:translateY(-3px)}60%{transform:none}", ms: 700, times: 3, isHard: true },
    pulse: { frames: "0%,100%{opacity:1}50%{opacity:.5}", ms: 900, times: 3 },
  },
  // Broken, blocked or late: a few times, then it rests.
  attention: {
    blink: { frames: "0%{opacity:1}50%{opacity:.35}", ms: 800, times: 4, isHard: true },
    nudge: { frames: "0%,40%{transform:none}10%,30%{transform:translateX(2px)}20%{transform:translateX(-1px)}", ms: 1400, times: 3, isHard: true },
  },
  // Work goes on.
  load: {
    shimmer: { frames: "0%,100%{opacity:1}50%{opacity:.45}", ms: 1600, times: "infinite" },
    blocks: { frames: "0%{opacity:1}50%{opacity:.4}", ms: 1000, times: "infinite", isHard: true },
  },
} as const satisfies Record<string, Record<string, Effect>>;
export type Moment = keyof typeof EFFECTS;
export type Variant<M extends Moment> = keyof (typeof EFFECTS)[M];
export const MOMENTS = Object.keys(EFFECTS) as Moment[];

export type Motion = {
  // 1 is as written above; 2 takes twice as long.
  pace: number;
  // `steps` moves in whole jumps.
  easing: "smooth" | "steps";
  // Which effect a moment has; "none" switches it off.
  use: { [M in Moment]: Variant<M> | "none" };
};
export type Style = { view: View; density: Density; motion: Motion };
export type StyleChoice = { view?: View; density?: Density; motion?: Partial<Omit<Motion, "use">> & { use?: Partial<Motion["use"]> } };

export const STYLE: Style = {
  view: "expanded",
  density: "cosy",
  motion: {
    pace: 1,
    easing: "smooth",
    use: { enter: "slide", open: "rise", change: "glow", status: "fill", badge: "hop", attention: "blink", load: "shimmer" },
  },
};
// No effects at all; the bot has a switch of its own, `isStill`.
export const NO_EFFECTS: Motion["use"] = { enter: "none", open: "none", change: "none", status: "none", badge: "none", attention: "none", load: "none" };

export function styleOf(choice: StyleChoice = {}): Style {
  const { motion = {} } = choice;
  return {
    view: choice.view ?? STYLE.view,
    density: choice.density ?? STYLE.density,
    motion: { pace: motion.pace ?? STYLE.motion.pace, easing: motion.easing ?? STYLE.motion.easing, use: { ...STYLE.motion.use, ...motion.use } },
  };
}

// Puts a moment's effect on a part of a drawing. `order` lets things follow each other; from the sixth on they come together, so that
// a long list does not keep anyone waiting. Who asks for less motion sees it at rest.
export function animate(moment: Moment, body: string, motion: Motion, order = 0): string {
  const isGround = moment === "change";
  const effect = (EFFECTS[moment] as Record<string, Effect>)[motion.use[moment]];
  // The ground of a change is only there to move.
  if (!effect || !body) return isGround ? "" : body;
  const name = `fx-${moment}`;
  const ms = Math.round(effect.ms * motion.pace);
  const timing = effect.isHard ? "step-end" : motion.easing === "steps" ? `steps(${Math.max(2, Math.round(ms / 90))})` : "ease-out";
  const css =
    `.${name}{transform-box:fill-box;transform-origin:${isGround ? "left" : "center"}${isGround ? ";opacity:0" : ""}}` +
    `@media (prefers-reduced-motion:no-preference){.${name}{animation:${name} ${ms}ms ${timing} ${Math.round(Math.min(order, 6) * 45 * motion.pace)}ms ${effect.times ?? 1} both}@keyframes ${name}{${effect.frames}}}`;
  return `<style>${css}</style><g class="${name}">${body}</g>`;
}
