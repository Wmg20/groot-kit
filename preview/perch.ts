// The bot on the window of the overview. It has the whole edge to itself: it walks along it, and stops for something small (its phone, its
// tablet, a look over the edge, a nap). Now and then, as it is about to walk on, it answers how things stand.
import { bot, frame, moving, roaming, strolled, type Look, type Mood, type Shape } from "../kit";

// How it goes about in each scene, and what it does there, in turn. It neither naps nor peeks while there is work or something is broken.
const WAYS: Record<string, { goes: Mood; does: readonly Mood[] }> = {
  work: { goes: "work", does: ["think", "hello", "dance"] },
  needs: { goes: "call", does: ["ping", "comment", "call"] },
  broken: { goes: "think", does: ["alarm", "think"] },
  ready: { goes: "happy", does: ["done", "hello", "dance"] },
};
// Full rounds of each move, in seconds, so that none is cut short.
const LASTS: Partial<Record<Mood, number>> = { think: 4.8, hello: 4.2, dance: 4.8, done: 4.8, ping: 3.2, comment: 4.2, call: 3, alarm: 3.2 };
// Half its size, as on the folded line: its steps are made for that. The drawing is then shown 2 or 4 times as large.
const [HALF, LEFT, RIGHT, TALL] = [0.5, 14, 52, 30];

type Shown = { scene: string; look: Look; shape: Shape; isPlaying: boolean; room: number; zoom: number };
// `draw` puts a drawing in its place. `isCalm`: who asks for less motion sees it stand.
export function perch(draw: (source: string, width: number) => void, isCalm: boolean) {
  let shown: Shown | undefined;
  // Its own clock, in seconds: it stands while the bot does something at its place.
  let clock = -1;
  let since = 0;
  let isGoing = false;
  let turn = 0;
  let timer = 0;
  const far = () => Math.max(0, Math.floor(shown!.room / shown!.zoom) - LEFT - RIGHT);
  const time = () => (isGoing ? clock + (performance.now() - since) / 1000 : clock);
  // The next moment from `from` on at which it has put everything away and is about to walk.
  const nextLeave = (from: number, isThere = (_x: number) => true) => {
    for (let at = from; at < from + 300; at += 0.05)
      if (strolled(far(), at - 0.4) === strolled(far(), at) && strolled(far(), at + 0.2) !== strolled(far(), at) && isThere(strolled(far(), at))) return at;
    return from;
  };
  const put = (mood: Mood) => {
    const { look, shape, isPlaying, room, zoom } = shown!;
    const body = bot(look, 0, 0, mood, { shape, isStill: !isPlaying, isWalking: isGoing, isRoaming: isGoing });
    const moves = isGoing && isPlaying ? moving(`.stroll{animation:none}${roaming(far(), clock, mood, shape !== "dog")}`) : "";
    const x = LEFT + (isGoing ? 0 : strolled(far(), clock));
    draw(frame(room / zoom, TALL, `<g class="walk"><g transform="translate(${x} ${TALL - 40 * HALF}) scale(${HALF})">${body}</g></g>${moves}`), room);
  };
  const later = (seconds: number, next: () => void) => {
    clearTimeout(timer);
    if (shown!.isPlaying && !isCalm) timer = setTimeout(next, seconds * 1000) as never;
  };
  const go = () => {
    isGoing = true;
    since = performance.now();
    put(WAYS[shown!.scene]!.goes);
    // Two stops, then an answer.
    const wait = () => {
      const now = time();
      const end = nextLeave(nextLeave(now + 1) + 1);
      later(end - now, () => {
        // A page in the background is told late: it waits for the next good moment.
        if (time() - end > 0.3) return wait();
        clock = end;
        answer();
      });
    };
    wait();
  };
  const answer = () => {
    isGoing = false;
    const { does } = WAYS[shown!.scene]!;
    const mood = does[turn++ % does.length]!;
    put(mood);
    later(LASTS[mood] ?? 4, go);
  };
  return (next: Shown) => {
    const was = shown;
    if (was && (Object.keys(next) as (keyof Shown)[]).every((key) => was[key] === next[key])) return;
    if (was) clock = time();
    shown = next;
    // It begins at the far end, away from the words. Its stops are whole steps, so the last is up to 3 short of the end.
    if (clock < 0 || was?.room !== next.room) clock = nextLeave(1, (x) => x > far() - 4);
    if (was?.scene !== next.scene) turn = 0;
    answer();
  };
}
