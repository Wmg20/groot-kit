import type { EngineInterface } from "claude-code";
import { JOYS, type Mood } from "./motion";

// Sound. One short clip for each mood; a mood without an `asset` is silent. `ms` is the clip's length. They are made
// from the kit's own voice by preview/clips.mjs, all equally loud (about -18 dB). `level` brings a clip of your own to the same loudness.
export type Tier = "press" | "mood" | "news" | "alert" | "hero";
type Clip = { asset?: string; ms: number; tier: Tier; level: number; use: string };

// What a tier is for, the weakest first, and how loud it is beside the others: a narrow range, so that none stands out.
export const TIERS: Record<Tier, { gain: number; use: string }> = {
  press: { gain: 0.5, use: "Answers a press. Hardly heard, and the first to leave out." },
  mood: { gain: 0.7, use: "The bot's own mood changed. Nice to have." },
  news: { gain: 1, use: "Something came for the user. Short, since it comes often." },
  alert: { gain: 1.2, use: "Something broke." },
  hero: { gain: 1, use: "A rare, happy moment: a hello, a finish." },
};
export const SOUNDS: Record<Mood, Clip> = {
  hop: { asset: "sounds/hop.wav", ms: 111, tier: "press", level: 1, use: "Any press: a row, a section, a switch." },
  dance: { asset: "sounds/dance.wav", ms: 836, tier: "hero", level: 1, use: "The panel opens at any other hour." },
  hello: { asset: "sounds/hello.wav", ms: 491, tier: "hero", level: 1, use: "The panel opens in the morning, from 5 to noon." },
  ping: { asset: "sounds/attention.wav", ms: 491, tier: "news", level: 1, use: "Something else needs the user." },
  comment: { asset: "sounds/comment.wav", ms: 318, tier: "news", level: 1, use: "A comment or a reply came." },
  task: { asset: "sounds/task.wav", ms: 376, tier: "news", level: 1, use: "Something new on the list." },
  done: { asset: "sounds/done.wav", ms: 491, tier: "hero", level: 1, use: "A task is finished." },
  cheer: { asset: "sounds/merged.wav", ms: 951, tier: "hero", level: 1, use: "The big win: a merge, a release." },
  think: { ms: 0, tier: "mood", level: 0, use: "The agent is thinking. Silent on purpose: it comes with every turn." },
  work: { asset: "sounds/work.wav", ms: 433, tier: "mood", level: 1, use: "Work starts." },
  alarm: { asset: "sounds/alarm.wav", ms: 606, tier: "alert", level: 1, use: "Something of the user's broke." },
  knock: { ms: 0, tier: "mood", level: 0, use: "The agent waits for the user. Silent on purpose: the chat tells it in its own way." },
  call: { asset: "sounds/call.wav", ms: 376, tier: "news", level: 1, use: "The user's turn." },
  tired: { asset: "sounds/tired.wav", ms: 721, tier: "mood", level: 1, use: "The day is over." },
  watch: { asset: "sounds/watch.wav", ms: 433, tier: "mood", level: 1, use: "Something runs on its own." },
  happy: { asset: "sounds/happy.wav", ms: 433, tier: "mood", level: 1, use: "All clear after a good day." },
  sleep: { asset: "sounds/sleep.wav", ms: 606, tier: "mood", level: 1, use: "Nothing to do." },
};

// How loud: the user's own choice.
export const VOLUME = { low: 0.4, mid: 1, high: 1.8 } as const;

// Two clips at once are two clips lost. For a moment after one, only a stronger one is heard; presses in a row each click.
export const QUIET = 1500;
export type Heard = { mood: Mood; at: number };
const strength = (mood: Mood) => Object.keys(TIERS).indexOf(SOUNDS[mood].tier) * 100 + (JOYS as readonly string[]).indexOf(mood);
export function isHeard(last: Heard | undefined, mood: Mood, at: number): boolean {
  if (!SOUNDS[mood].asset) return false;
  if (last && SOUNDS[mood].tier === "press" && SOUNDS[last.mood].tier === "press") return true;
  return !last || at - last.at >= QUIET || strength(mood) > strength(last.mood);
}
export function gainOf(mood: Mood, volume: number = VOLUME.mid): number {
  return SOUNDS[mood].level * TIERS[SOUNDS[mood].tier].gain * volume;
}

// Whose turn it is, for clips and voices alike: the signal for the new sound, which stops the one before it; undefined where it stays
// silent. `isAsked`: the user pressed to hear it, so it plays whatever came before.
let last: Heard | undefined;
let sounding: AbortController | undefined;
export function takeTurn(mood: Mood, isAsked = false): AbortSignal | undefined {
  const now = Date.now();
  if (!isAsked && !isHeard(last, mood, now)) return undefined;
  last = { mood, at: now };
  sounding?.abort();
  sounding = new AbortController();
  return sounding.signal;
}
// Plays a mood's clip. The caller asks first whether the user has sounds on; a clip that cannot play is no error.
export function play($: EngineInterface, mood: Mood, volume: number = VOLUME.mid, isAsked = false) {
  const { asset } = SOUNDS[mood];
  const signal = asset ? takeTurn(mood, isAsked) : undefined;
  if (asset && signal) void $.audio.play({ asset }, { gain: gainOf(mood, volume), signal }).catch(() => undefined);
}
