import type { Look } from "./looks";
import type { Mood } from "./motion";

// The dog, from the side, looking to the right. It stands on all four, sits with its rump on the ground, or lies with its chin on its paws;
// to turn round it faces you for a moment. Its parts: .tail and .tip wag, .head nods, .bark is its open mouth, .back breathes. A dog that
// goes about has all its poses with it, and `roaming` shows the one that fits: .pose-up, .pose-sit, .pose-head, .pose-lie, .pose-side, .pose-front.
const SITS: readonly Mood[] = ["watch", "call", "comment", "hello", "tired"];
const BARKS: readonly Mood[] = ["ping", "call", "comment", "task", "hello", "alarm"];
export type Pose = "up" | "sit" | "lie";
export const poseOf = (mood: Mood, isWalking: boolean): Pose => (isWalking ? "up" : mood === "sleep" ? "lie" : SITS.includes(mood) ? "sit" : "up");
type Made = { isWalking: boolean; isRoaming: boolean; isRaised: boolean; isSmiling: boolean; isLow: boolean; light: string; eyes: (ink: string, top: number, ...places: number[]) => string; feet: (odd: string, even: string) => string };
export function dog(look: Look, x: number, y: number, mood: Mood, { isWalking, isRoaming, isRaised, isSmiling, isLow, light, eyes, feet }: Made): string {
  const part = (name: string, inside: string) => `<g class="${name}">${inside}</g>`;
  const paint = (ink: string, inside: string) => `<g fill="${ink}">${inside}</g>`;
  const box = (left: number, top: number, wide: number, tall: number) => `<rect x="${x + left}" y="${y + top}" width="${wide}" height="${tall}"/>`;
  const shade = (inside: string) => `<g fill="${look.back}" fill-opacity=".4">${inside}</g>`;
  const pose = poseOf(mood, isWalking);
  const isPerked = isRaised || isSmiling || mood === "ping";
  // Two pieces on a root that stays, each a little over the one below it, so that it bends and never comes off.
  const tail = (left: number, top: number) => part("other", box(left + 2, top, 7, 4) + part("tail", box(left, top - 6, 4, 8) + part("tip", box(left, top - 12, 4, 7))));
  const hangs = (top: number) => part("other", box(6, top, 6, 4) + box(3, top + 2, 4, 8));
  // The paw that it gives hangs on a leg that stays; to knock it reaches as far as the edge.
  const paw = () => box(40, 28, 4, 7) + part("arm", mood === "knock" ? box(40, 38, 20, 4) + box(58, 34, 6, 5) : box(40, 38, 12, 4) + box(50, 34, 5, 5));
  const up = () => {
    const leg = (left: number) => box(left, 28, 4, 12);
    return feet(leg(12) + leg(34), leg(18) + (isRaised ? "" : leg(40))) + part("trunk", (isLow ? hangs(18) : tail(4, 15)) + box(10, 16, 34, 14) + shade(box(16, 16, 12, 6)) + (isRaised ? paw() : ""));
  };
  const sit = () =>
    part("trunk", (isLow ? box(2, 36, 10, 4) : tail(3, 35)) + box(28, 16, 16, 15) + box(20, 20, 10, 14) + box(14, 24, 10, 10) + box(10, 28, 18, 12) + box(26, 37, 5, 3) + shade(box(22, 20, 6, 4) + box(18, 24, 6, 4)) + shade(box(26, 34, 2, 3)) + box(34, 28, 4, 12) + (isRaised ? paw() : box(40, 28, 4, 12)));
  const head = () =>
    part(
      "head",
      box(32, 2, 24, 20) + box(52, 12, 10, 8) +
        (isPerked ? box(34, -6, 4, 4) + box(34, -2, 8, 6) + shade(box(36, 0, 4, 6)) : shade(isLow ? box(32, 6, 8, 16) : box(32, 2, 8, 14))) +
        paint(look.back, box(59, 11, 4, 4)) +
        // The one place where this red is no trouble: its tongue.
        (isSmiling ? paint(look.ink.bad, box(54, 20, 4, 5)) : "") +
        (BARKS.includes(mood) && !isWalking ? part("bark", paint(look.back, box(51, 17, 11, 4)) + paint(look.ink.bad, box(53, 19, 5, 2)) + box(49, 21, 10, 3) + paint(look.ink.strong, box(66, 15, 4, 2) + box(65, 20, 4, 2))) : "") +
        paint(light, box(32, 22, 14, 3)) +
        eyes(look.back, 8, 46),
    );
  const lie = () =>
    box(2, 36, 9, 4) + box(0, 33, 4, 5) + part("back", box(13, 25, 20, 6)) + box(8, 29, 34, 11) + box(10, 27, 26, 4) + shade(box(15, 29, 12, 5)) +
    box(34, 20, 22, 16) + box(54, 28, 9, 8) + box(42, 36, 22, 4) + shade(box(34, 22, 8, 14) + box(44, 36, 20, 1)) + paint(look.back, box(60, 27, 4, 4) + box(45, 28, 8, 2)) + paint(light, box(30, 28, 3, 9));
  const front = () =>
    box(22, 30, 5, 10) + box(37, 30, 5, 10) + box(21, 20, 22, 14) + box(20, 1, 24, 20) + shade(box(15, 3, 6, 14) + box(43, 3, 6, 14)) + box(15, 3, 5, 14) + box(44, 3, 5, 14) + shade(box(15, 3, 5, 14) + box(44, 3, 5, 14)) +
    paint(look.back, box(25, 8, 4, 7) + box(35, 8, 4, 7) + box(30, 15, 4, 3)) + paint(light, box(24, 21, 16, 3));
  if (isRoaming) return part("turn", part("pose-side", part("pose-up", up()) + part("pose-sit", sit()) + part("pose-head", head()) + part("pose-lie", lie())) + part("pose-front", front()));
  if (pose === "lie") return part("turn", lie());
  const side = (pose === "sit" ? sit() : up()) + head();
  return part("turn", mood === "work" || isWalking ? part("pose-side", side) + part("pose-front", front()) : side);
}
// What is out of sight until a move shows it.
export const HIDDEN = "<style>.pose-sit,.pose-lie,.pose-front,.bark{opacity:0}</style>";

// What the dog does otherwise than the rest, after the moves of its mood. Who sits or lies has its rump on the ground: only its head or its
// back moves.
export function dogMoves(mood: Mood, isLow: boolean, isPerked: boolean, isWalking: boolean): string {
  const pose = poseOf(mood, isWalking);
  const beat = isPerked ? 0.4 : 1.2;
  const loop = "ease-in-out infinite";
  return (
    ".other{animation:none}" +
    (isLow ? "" : `.tail{animation:wag ${beat}s ${loop}}.tip{animation:wag ${beat}s ${loop} -${(beat * 0.9).toFixed(2)}s}@keyframes wag{0%,100%{transform:translateX(-2px)}50%{transform:translateX(2px)}}`) +
    (pose === "up" ? "" : ".trunk{animation:none}") +
    (pose === "lie" ? `.back{animation:sigh 4.5s ${loop}}@keyframes sigh{0%,100%{transform:none}45%,55%{transform:translateY(-2px)}}` : "") +
    (mood === "tired" ? `.head{animation:nods 5s ${loop}}@keyframes nods{0%,86%,100%{transform:none}50%{transform:translateY(3px)}70%{transform:translateY(5px)}77%{transform:translateY(-1px)}}` : "") +
    // Two barks and a rest: its head goes up with each.
    (BARKS.includes(mood) && !isWalking
      ? ".bark{animation:bark 2.4s linear infinite}@keyframes bark{0%,5%,13%,19%,27%,100%{opacity:0}6%,12%,20%,26%{opacity:1}}" +
        ".head{animation:toss 2.4s linear infinite}@keyframes toss{0%,4%,14%,18%,28%,100%{transform:none}7%,11%,21%,25%{transform:translate(1px,-3px)}}"
      : "") +
    // At each end of its stroll, round the moment at which `turn-legs` turns it.
    (mood === "work" ? turnsRound("10s step-end -2.25s infinite", [[46.5, 49.5], [96.5, 99.5]]) : "")
  );
}
// It faces you in these shares of a round, and is seen from its side in the rest.
export function turnsRound(run: string, times: readonly (readonly [from: number, to: number])[]): string {
  const frames = (out: number, back: number) =>
    `0%{opacity:${times[0]?.[0] === 0 ? back : out}}` + times.map(([from, to]) => `${from.toFixed(3)}%{opacity:${back}}${to.toFixed(3)}%{opacity:${out}}`).join("") + `100%{opacity:${out}}`;
  return `.pose-side{animation:aside ${run}}@keyframes aside{${frames(1, 0)}}.pose-front{animation:front ${run}}@keyframes front{${frames(0, 1)}}`;
}
