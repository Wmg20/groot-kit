import type { EngineInterface } from "claude-code";
import type { Shape } from "./bot";
import type { Task } from "./children";
import type { Mood } from "./motion";
import { SOUNDS, takeTurn, TIERS, VOLUME } from "./sounds";

// Voices. Each version of the bot babbles in its own way, and its children have the same voice, higher and quicker, each at its own
// pitch. Nothing is recorded: a few notes are made of partials when they are needed, and handed over as a WAV, which plays everywhere.
type Voice = {
  use: string;
  base: number; // the pitch it speaks at, in Hz
  step: number; // one beat, in ms
  partials: readonly (readonly [ratio: number, level: number])[];
  vowels: readonly (readonly [number, number])[]; // where the mouth is, note by note, as two peaks in Hz; none for what has no mouth
  attack: number; // ms until a note is there
  fall: number; // how fast it dies away: 0 holds it
  slide: number; // semitones it comes from, below its note or above it
  sway: number; // vibrato, in semitones
  air: number; // breath, from 0 to 1
};
const series = (count: number, level: (n: number) => number) => Array.from({ length: count }, (_, at) => [at + 1, level(at + 1)] as const).filter(([, one]) => one !== 0);
const [AH, OH, EE, OO] = [[800, 1250], [480, 900], [320, 2300], [340, 760]] as const;

export const VOICES: Record<Shape, Voice> = {
  prompt: { use: "Clipped beeps, like a terminal.", base: 440, step: 85, partials: series(12, (n) => Math.sin(n * Math.PI * 0.25) / n), vowels: [], attack: 2, fall: 1, slide: 0, sway: 0, air: 0 },
  classic: { use: "Warm and round. It chats.", base: 262, step: 115, partials: series(15, (n) => (n % 2) / n), vowels: [AH, OH, EE], attack: 8, fall: 1.5, slide: -2, sway: 0.1, air: 0 },
  lamp: { use: "A small bell.", base: 523, step: 120, partials: [[1, 1], [2.76, 0.45], [5.4, 0.2]], vowels: [], attack: 1, fall: 4, slide: 0, sway: 0, air: 0 },
  visor: { use: "Deep and level, a machine.", base: 131, step: 130, partials: series(24, (n) => 1 / n), vowels: [OH, AH, OO], attack: 5, fall: 0.4, slide: 0, sway: 0, air: 0 },
  eye: { use: "One clear whistle that bends.", base: 587, step: 130, partials: [[1, 1], [2, 0.06]], vowels: [], attack: 15, fall: 0.5, slide: 5, sway: 0, air: 0.03 },
  hover: { use: "It hums, and never quite stands still.", base: 330, step: 150, partials: [[1, 1], [2, 0.25], [3, 0.08]], vowels: [], attack: 45, fall: 0.3, slide: -4, sway: 0.5, air: 0 },
  sprout: { use: "Taps on wood.", base: 392, step: 105, partials: [[1, 1], [3.9, 0.3], [9.2, 0.08]], vowels: [], attack: 1, fall: 8, slide: 0, sway: 0, air: 0 },
  outline: { use: "Hardly more than breath.", base: 494, step: 125, partials: [[1, 0.6], [2, 0.1]], vowels: [], attack: 25, fall: 1, slide: -1, sway: 0.15, air: 0.5 },
  dog: { use: "Barks, whines, growls and snores.", base: 330, step: 105, partials: series(18, (n) => 1 / n ** 0.8), vowels: [AH, OH], attack: 4, fall: 5, slide: 9, sway: 0, air: 0.12 },
};

// What is said: semitones from the voice's pitch, and beats. Up is good or a question, down is trouble or rest.
type Tune = readonly (readonly [semitones: number, beats: number, how?: Call])[];
// The dog does not sing. What it does instead of a note: a bark opens its mouth and shuts it, a whine slides down through its nose, a growl
// rattles, a pant and a snore are breath.
export type Call = "bark" | "whine" | "growl" | "pant" | "snore" | "rest";
export const TUNES: Partial<Record<Mood, Tune>> = {
  hop: [[0, 0.7]],
  hello: [[0, 1], [4, 1], [7, 2]],
  dance: [[0, 1], [4, 1], [7, 1], [4, 1], [7, 1], [12, 2]],
  ping: [[5, 1], [5, 1], [9, 2]],
  comment: [[4, 1], [7, 1.5]],
  task: [[0, 1], [5, 2]],
  done: [[0, 1], [7, 1], [12, 2]],
  cheer: [[0, 1], [4, 1], [7, 1], [12, 1.5], [7, 1], [12, 2.5]],
  work: [[0, 1], [0, 1], [2, 1.5]],
  alarm: [[3, 1], [-2, 1], [3, 1], [-2, 2]],
  call: [[0, 1], [7, 2]],
  tired: [[4, 1.5], [2, 1.5], [-3, 3]],
  watch: [[0, 1], [2, 1], [0, 1.5]],
  happy: [[4, 1], [7, 1], [9, 1.5]],
  sleep: [[0, 2], [-5, 3]],
};
// What a child answers when it is pressed, by what it does.
export const CHILD_TUNES: Record<Task, Tune> = {
  reading: [[0, 1], [2, 1], [4, 1.5]],
  searching: [[0, 1], [5, 1], [2, 1], [7, 1.5]],
  building: [[0, 0.7], [0, 0.7], [4, 1], [0, 1.5]],
  testing: [[4, 0.7], [4, 0.7], [7, 1.5]],
  working: [[0, 1], [2, 1.5]],
  stuck: [[5, 1], [2, 1], [9, 2.5]],
  queued: [[2, 1.5], [0, 2]],
  quiet: [[0, 1.5], [-4, 3]],
  finished: [[7, 1], [12, 2]],
};

// What the dog says for the same moods, and its puppies for the steps that are no barking matter.
export const DOG_TUNES: Partial<Record<Mood, Tune>> = {
  hop: [[3, 1, "bark"]],
  hello: [[0, 1.3, "bark"], [0, 0.4, "rest"], [3, 1.6, "bark"]],
  dance: [[2, 1, "bark"], [5, 1, "bark"], [0, 0.6, "rest"], [2, 1, "bark"], [5, 1, "bark"], [7, 1.4, "bark"]],
  ping: [[2, 1.2, "bark"], [2, 1.2, "bark"], [0, 0.6, "rest"], [4, 1.5, "bark"]],
  comment: [[-3, 1.2, "bark"], [0, 0.3, "rest"], [2, 1.2, "bark"]],
  task: [[2, 1.1, "bark"], [4, 1.5, "bark"]],
  done: [[2, 1.1, "bark"], [5, 1.3, "bark"], [0, 0.4, "rest"], [3, 2.5, "whine"]],
  cheer: [[2, 1, "bark"], [5, 1, "bark"], [7, 1.3, "bark"], [0, 0.5, "rest"], [5, 1, "bark"], [7, 1, "bark"], [9, 1.6, "bark"]],
  work: [[0, 1.3, "pant"], [0, 1.3, "pant"], [0, 1.3, "pant"]],
  alarm: [[0, 4, "growl"], [-2, 1.3, "bark"], [-2, 1.6, "bark"]],
  call: [[4, 3, "whine"], [0, 0.4, "rest"], [2, 1.5, "bark"]],
  tired: [[0, 6, "whine"]],
  watch: [[3, 3, "growl"], [-5, 1.3, "bark"]],
  happy: [[2, 1.2, "pant"], [2, 1.2, "pant"], [5, 1.4, "bark"]],
  sleep: [[0, 4, "snore"], [0, 1, "rest"], [-2, 4.5, "snore"]],
};
const PUPPY_TUNES: Partial<Record<Task, Tune>> = {
  reading: [[0, 2, "pant"], [2, 1.5, "bark"]],
  stuck: [[4, 3.5, "whine"], [4, 1.5, "bark"]],
  queued: [[0, 3.5, "whine"]],
  quiet: [[0, 4, "snore"], [0, 1, "rest"], [-1, 4, "snore"]],
};

// A child's own pitch and pace, from the number in its id: the ones beside each other differ, and each keeps its own while it lives.
const PITCHES = [7, 10, 14, 8, 12, 16, 9] as const;
const PACES = [0.8, 0.7, 0.9] as const;
export function childVoice(id: string): { up: number; pace: number } {
  const number = Number(/(\d{1,9})\D*$/.exec(id)?.[1] ?? [...id].reduce((sum, one) => sum + one.charCodeAt(0), 0));
  return { up: PITCHES[number % PITCHES.length]!, pace: PACES[number % PACES.length]! };
}

// Who speaks: a version of the bot, or its child of that id. And what: a mood, or a child's step.
export type Speaker = { shape: Shape; child?: string };
const RATE = 22050;
const LOUDNESS = 0.126; // -18 dB, as the clips
export function samplesOf({ shape, child }: Speaker, tune: Tune): Float32Array {
  if (shape === "dog") return barks(tune, child);
  const voice = VOICES[shape];
  const { up, pace } = child === undefined ? { up: 0, pace: 1 } : childVoice(child);
  const beat = (voice.step * pace * RATE) / 1000;
  const GAP = 0.12;
  const long = (beats: number) => Math.round(beats * beat);
  const out = new Float32Array(tune.reduce((sum, [, beats]) => sum + long(beats), 0) + Math.round(RATE * 0.03));
  const attack = (voice.attack * RATE) / 1000;
  // A child's mouth is smaller, so its vowels lie higher.
  const mouth = child === undefined ? 1 : 1.25;
  // The same breath each time: what is said twice sounds the same.
  let seed = 7;
  const breath = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let from = 0;
  tune.forEach(([semitones, beats], at) => {
    const all = long(beats);
    const sounding = all * (1 - GAP);
    const note = voice.base * 2 ** ((semitones + up) / 12);
    const vowel = voice.vowels[at % (voice.vowels.length || 1)];
    // A partial is as loud as the mouth lets it be; none lies near the top of what the rate can hold.
    const partials = voice.partials
      .map(([ratio, level]) => {
        const hz = note * ratio;
        const open = vowel ? vowel.reduce((sum, peak, n) => sum + (n ? 0.6 : 1) / (1 + ((hz - peak * mouth) / 220) ** 2), 0.08) : 1;
        return { ratio, level: hz > 8000 ? 0 : level * open };
      })
      .filter((one) => one.level !== 0);
    let phase = 0;
    let air = 0;
    for (let n = 0; n < sounding; n++) {
      const seconds = n / RATE;
      const bend = voice.slide * Math.exp(-seconds / 0.03) + voice.sway * Math.sin(2 * Math.PI * 6 * seconds);
      phase += (note * 2 ** (bend / 12)) / RATE;
      let sum = 0;
      for (const { ratio, level } of partials) sum += level * Math.sin(2 * Math.PI * phase * ratio);
      air += (breath() - air) * 0.35;
      const left = sounding - n;
      const shape = Math.min(1, n / attack) * Math.min(1, left / (RATE * 0.012)) * Math.exp((-voice.fall * n) / sounding);
      out[from + n] = (sum + air * voice.air) * shape;
    }
    from += all;
  });
  return levelled(out);
}
// As loud as every other, and never past what the speaker can give.
function levelled(out: Float32Array): Float32Array {
  const power = Math.sqrt(out.reduce((sum, one) => sum + one * one, 0) / out.length) || 1;
  const peak = out.reduce((most, one) => Math.max(most, Math.abs(one)), 0) || 1;
  const gain = Math.min(LOUDNESS / power, 0.9 / peak);
  return out.map((one) => one * gain);
}

// The dog's own mouth. Each call has its pitch over its time, how far its mouth is open (from OO to AH), its breath and its rattle, all from
// 0 to 1 over the call, and how it swells and dies.
type Throat = { beat: number; pitch: (t: number) => number; open: (t: number) => number; air: number; rattle: readonly [hz: number, deep: number]; loud: (t: number) => number; tone: number };
const dies = (t: number, attack: number, fall: number) => Math.min(1, t / attack) * Math.exp(-fall * t) * Math.min(1, (1 - t) / 0.08);
const swells = (t: number) => Math.sin(Math.PI * Math.min(1, t)) ** 0.8;
const THROATS: Record<Exclude<Call, "rest">, Throat> = {
  // Up fast and down again, in semitones: that bend is what makes it a bark.
  bark: { beat: 125, pitch: (t) => -4 + 9 * Math.sin(Math.PI * Math.min(1, t * 1.25) ** 0.6) - 5 * t, open: (t) => Math.sin(Math.PI * Math.min(1, t * 1.15)), air: 0.5, rattle: [85, 0.35], loud: (t) => dies(t, 0.05, 2.2), tone: 1 },
  whine: { beat: 125, pitch: (t) => 16 + 3 * Math.sin(Math.PI * t) - 7 * t ** 2 + 0.3 * Math.sin(2 * Math.PI * 4 * t), open: () => 0.15, air: 0.06, rattle: [0, 0], loud: (t) => swells(t), tone: 0.15 },
  growl: { beat: 110, pitch: (t) => -17 + 2 * t, open: (t) => 0.2 + 0.3 * t, air: 0.35, rattle: [27, 0.75], loud: (t) => swells(t), tone: 1 },
  pant: { beat: 130, pitch: () => 0, open: () => 0.8, air: 1, rattle: [0, 0], loud: (t) => swells(Math.min(1, t * 1.5)), tone: 0 },
  snore: { beat: 120, pitch: (t) => -24 + 2 * Math.sin(Math.PI * t), open: () => 0.1, air: 0.6, rattle: [22, 0.8], loud: (t) => swells(t), tone: 0.7 },
};
function barks(tune: Tune, child?: string): Float32Array {
  const voice = VOICES.dog;
  const { up, pace } = child === undefined ? { up: 0, pace: 1 } : childVoice(child);
  const mouth = child === undefined ? 1 : 1.3;
  const long = tune.map(([, beats, how = "bark"]) => Math.round((beats * (how === "rest" ? 120 : THROATS[how].beat) * pace * RATE) / 1000));
  const gap = Math.round(RATE * 0.035);
  const out = new Float32Array(long.reduce((sum, one) => sum + one + gap, 0));
  let seed = 7;
  const breath = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let from = 0;
  tune.forEach(([semitones, , how = "bark"], at) => {
    const all = long[at]!;
    if (how !== "rest") {
      const throat = THROATS[how];
      // A bark is no note: it keeps to the tune only by half.
      const note = voice.base * 2 ** ((semitones / 2 + up) / 12);
      const [rate, deep] = throat.rattle;
      const loudAt = (n: number) => Math.max(0, throat.loud(Math.min(1, n / all))) * (1 - deep * (0.5 + 0.5 * Math.sin((2 * Math.PI * rate * n) / RATE)));
      let phase = 0;
      // Breath, through the same two peaks as the voice: each has its last two values.
      let [a1, a2, b1, b2] = [0, 0, 0, 0];
      // What changes slowly is worked out every so often and not for each sample: a clip has to be there at once.
      const EVERY = 32;
      for (let start = 0; start < all; start += EVERY) {
        const t = start / all;
        const turn = (2 * Math.PI * note * 2 ** (throat.pitch(t) / 12)) / RATE;
        const open = Math.max(0, throat.open(t));
        const [low, high] = [0, 1].map((n) => (OO[n]! * (1 - open) + AH[n]! * open) * mouth) as [number, number];
        const levels: number[] = [];
        for (let k = 1; throat.tone > 0 && k <= 18; k++) {
          const hz = (turn * k * RATE) / (2 * Math.PI);
          if (hz > 8000) break;
          levels.push((throat.tone < 0.5 ? throat.tone ** (k - 1) : 1 / k ** 0.7) * (0.1 + 1 / (1 + ((hz - low) / 260) ** 2) + 0.7 / (1 + ((hz - high) / 260) ** 2)));
        }
        const [turnA, turnB] = [1.88 * Math.cos((2 * Math.PI * low) / RATE), 1.88 * Math.cos((2 * Math.PI * high) / RATE)];
        const [loud, next] = [loudAt(start), loudAt(start + EVERY)];
        for (let n = 0; n < EVERY && start + n < all; n++) {
          phase += turn;
          // The sines of all overtones from the first one: each is twice the cosine times the last, less the one before.
          let sum = 0;
          let [before, sine] = [0, Math.sin(phase)];
          const twice = 2 * Math.cos(phase);
          for (let k = 0; k < levels.length; k++) {
            sum += levels[k]! * sine;
            const then = twice * sine - before;
            before = sine;
            sine = then;
          }
          const puff = breath() * 0.25;
          const a = puff + turnA * a1 - 0.8836 * a2;
          const b = puff + turnB * b1 - 0.8836 * b2;
          a2 = a1; a1 = a; b2 = b1; b1 = b;
          // Pressed a little, as a throat does: else a bark is one peak with nothing behind it.
          out[from + start + n] = Math.tanh((sum + (a + b) * throat.air) * 1.2) * (loud + ((next - loud) * n) / EVERY);
        }
      }
    }
    from += all + gap;
  });
  return levelled(out);
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function base64(bytes: Uint8Array): string {
  let said = "";
  for (let n = 0; n < bytes.length; n += 3) {
    const three = (bytes[n]! << 16) | ((bytes[n + 1] ?? 0) << 8) | (bytes[n + 2] ?? 0);
    const here = bytes.length - n;
    said += LETTERS[three >> 18]! + LETTERS[(three >> 12) & 63]! + (here > 1 ? LETTERS[(three >> 6) & 63]! : "=") + (here > 2 ? LETTERS[three & 63]! : "=");
  }
  return said;
}
function wav(samples: Float32Array): string {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const word = (at: number, said: string) => [...said].forEach((one, n) => (bytes[at + n] = one.charCodeAt(0)));
  word(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); word(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  word(36, "data"); view.setUint32(40, samples.length * 2, true);
  samples.forEach((one, n) => view.setInt16(44 + n * 2, Math.round(one * 32767), true));
  return base64(bytes);
}
const MIME = "audio/wav";
// The words of a mood or of a child's step, as a clip; undefined for what is silent on purpose.
export type Saying = { mood: Mood } | { task: Task };
export function sayingOf(who: Speaker, what: Saying): { base64: string; mime: string } | undefined {
  const isDog = who.shape === "dog";
  const tune = "task" in what ? ((isDog && PUPPY_TUNES[what.task]) || CHILD_TUNES[what.task]) : ((isDog && DOG_TUNES[what.mood]) || TUNES[what.mood]);
  return tune && { base64: wav(samplesOf(who, tune)), mime: MIME };
}
// Every voice has one loudness already, so only the tier and the user's volume count. An answer to a press is louder than its click.
export const voiceGain = (what: Saying, volume: number = VOLUME.mid) => ("task" in what ? TIERS.mood : TIERS[SOUNDS[what.mood].tier]).gain * volume;

// Says it, by the rules of `play`: the caller asks first whether sounds are on, a stronger one goes first, and never two at once: who is
// still speaking stops. An answer to a press counts as a press.
export function speak($: EngineInterface, who: Speaker, what: Saying, volume: number = VOLUME.mid, isAsked = false) {
  if ("mood" in what && !TUNES[what.mood]) return;
  const signal = takeTurn("task" in what ? "hop" : what.mood, isAsked);
  const clip = signal && sayingOf(who, what);
  if (clip) void $.audio.play(clip, { gain: voiceGain(what, volume), signal }).catch(() => undefined);
}
