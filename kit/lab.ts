import { NO_EFFECTS, type StyleChoice } from "./style";

// The lab: whole styles to compare side by side, in index.html and in /groot-kit. The kit itself never reads this file, so an idea can
// come and go here without a change to any component. One that proves itself moves into STYLE.
export const LAB = {
  standard: { label: "Standard", why: "Smooth and short. What the kit does by itself.", style: {} },
  pixel: { label: "Pixel", why: "Moves in whole steps, like the bot.", style: { motion: { easing: "steps", use: { enter: "blink", change: "sweep", status: "blink", load: "blocks" } } } },
  lively: { label: "Lively", why: "Slower and with more to see.", style: { density: "airy", motion: { pace: 1.6, use: { open: "slide", change: "sweep", attention: "nudge" } } } },
  dense: { label: "Dense", why: "For a long day: one line under each name, close together.", style: { view: "compact", density: "tight", motion: { pace: 0.7, use: { open: "fade", enter: "rise", badge: "pulse" } } } },
  still: { label: "Still", why: "No effects at all.", style: { motion: { use: NO_EFFECTS } } },
} as const satisfies Record<string, { label: string; why: string; style: StyleChoice }>;
export type Experiment = keyof typeof LAB;
