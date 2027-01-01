import type { Member } from "./team";

// The little plays of the team: what they say to each other, and who walks over to whom. Every play answers something that really happened.
// Two rules keep them honest: a line never says how good a result is, for nobody here knows; and while something waits for the user, no
// play is given. The lines are written here, so they cost nothing.
export type Feel = "calm" | "happy" | "proud" | "smug" | "worried" | "surprised" | "sorry" | "tired";
// Groot, the big one, is their boss, or thinks so.
export const BOSS = "groot";
export type Line = { who: Member | typeof BOSS; says: string; feels: Feel };
export type Item = "list" | "page" | "bulb" | "brick" | "bug";
// `walker` goes to `to`, with `item` in its hands if there is one, and back. `isSmoking`: something went wrong at the first speaker's.
// `boss`: Groot comes in to see `to`, with his coffee or his foam hammer. `extra`: a game of chess between the two, a bug that is chased, or
// joy for all of them.
export type Play = { name: PlayName; lines: Line[]; walker?: Member; to?: Member; item?: Item; isSmoking?: boolean; boss?: "coffee" | "hammer"; extra?: "chess" | "chase" | "joy" };

type Bank = Record<Member, readonly (readonly [string, Feel])[]>;
const ASKED: Bank = {
  planner: [["I have a list for this!", "happy"], ["Step 1: hello.", "calm"], ["Wait. Sharpening.", "worried"]],
  reviewer: [["Show me.", "smug"], ["I saw that click.", "smug"], ["Let me get my good lens.", "calm"]],
  researcher: [["Ooh, a mystery!", "surprised"], ["Where do we dig?", "happy"], ["I packed snacks.", "proud"]],
  builder: [["Me? Finally!", "surprised"], ["Five minutes. Tops.", "proud"], ["What could go wrong?", "happy"]],
  tester: [["Can I break it?", "happy"], ["My bug is ready.", "proud"], ["I love buttons.", "smug"]],
};
const STARTED: Bank = {
  planner: [["Step 1: agree on step 1.", "calm"], ["A list of lists it is.", "happy"]],
  reviewer: [["Don't mind me. I see all.", "smug"], ["Glasses on. Coffee on.", "calm"]],
  researcher: [["If I vanish, pull the rope.", "worried"], ["Down I go!", "happy"]],
  builder: [["Hard hat: on.", "proud"], ["Stand back. I have a hammer.", "happy"]],
  tester: [["Poke. Poke poke.", "smug"], ["Come here, little bug.", "happy"]],
};
const ENDED: Bank = {
  planner: [["Filed under F, for filed.", "proud"], ["Next list, please.", "calm"]],
  reviewer: [["I have notes.", "smug"], ["You may read it now.", "calm"]],
  researcher: [["Back from the hole!", "happy"], ["Also, I found a fossil.", "proud"]],
  builder: [["Tools down.", "proud"], ["That was five minutes. Roughly.", "smug"]],
  tester: [["Net down. Nap time.", "tired"], ["The bug says hi.", "happy"]],
};
const FAILED: Bank = {
  planner: [["That was not on the list.", "sorry"], ["Plan B. There is always a B.", "worried"]],
  reviewer: [["Well. That happened.", "sorry"], ["Nobody saw that.", "worried"]],
  researcher: [["The hole fell in.", "sorry"], ["Wrong hole.", "worried"]],
  builder: [["It was like that when I came.", "worried"], ["Who moved my wall?", "sorry"]],
  tester: [["For once, not my fault.", "sorry"], ["I broke the breaking.", "worried"]],
};
const STOPPED: Bank = {
  planner: [["Crossing it off.", "calm"]], reviewer: [["Pencils down.", "calm"]], researcher: [["Climbing out.", "calm"]], builder: [["Hammer down. Hands up.", "surprised"]], tester: [["The bug goes free.", "calm"]],
};
const LONG: Bank = {
  planner: [["The list has grown a list.", "worried"]], reviewer: [["Reading it twice. For fun.", "tired"]], researcher: [["It is a very deep hole.", "tired"]], builder: [["Five more minutes.", "worried"], ["Walls take time.", "calm"]], tester: [["This bug is fast.", "tired"]],
};
// What it says as it hands its work on, and as it takes it.
const GIVES: Bank = {
  planner: [["Here is the list. And its list.", "proud"], ["In order. Please keep it so.", "worried"]],
  reviewer: [["My notes. You are welcome.", "smug"], ["Read the small print.", "smug"]],
  researcher: [["Fresh from the hole!", "happy"], ["Careful, it glows.", "surprised"]],
  builder: [["Fresh bricks. Still warm.", "proud"], ["Be gentle with it.", "worried"]],
  tester: [["Look after my bug.", "worried"], ["This one bites.", "happy"]],
};
const TAKES: Bank = {
  planner: [["Into the list it goes.", "calm"], ["Is it alphabetical?", "worried"]],
  reviewer: [["I will look. Closely.", "smug"], ["Leave it with me.", "calm"]],
  researcher: [["For me? Ooh!", "surprised"], ["I shall dig into it.", "happy"]],
  builder: [["What could go wrong?", "happy"], ["I'll need a bigger hammer.", "proud"]],
  tester: [["May I break it now?", "happy"], ["Mine! Mine!", "surprised"]],
};
// Whom each goes to see once it has finished and nobody has gone on with its work, and what is said there.
const VISITS: Record<Member, readonly (readonly [Member, readonly [string, Feel], readonly [string, Feel]])[]> = {
  planner: [["builder", ["I made you a list.", "proud"], ["Is lunch on it?", "happy"]], ["researcher", ["Sorted by colour.", "proud"], ["I ate the green ones.", "worried"]]],
  reviewer: [["builder", ["A word, please.", "smug"], ["Is it a nice word?", "worried"]], ["planner", ["Page one. Line one.", "smug"], ["I need to sit down.", "worried"]]],
  researcher: [["planner", ["You'll never guess!", "surprised"], ["Is it in a list?", "calm"]], ["reviewer", ["I have a theory.", "proud"], ["Of course you do.", "smug"]]],
  builder: [["tester", ["Please be gentle.", "worried"], ["No promises.", "smug"]], ["reviewer", ["What do you think?", "worried"], ["Interesting choice.", "smug"]]],
  tester: [["builder", ["So, about your bricks...", "smug"], ["What about my bricks?", "worried"]], ["researcher", ["Want to pet my bug?", "happy"], ["Is it a fossil yet?", "surprised"]]],
};
const RACES: readonly (readonly [readonly [string, Feel], readonly [string, Feel]])[] = [[["Race you.", "smug"], ["You're on!", "happy"]], [["My half is bigger.", "proud"], ["My half has snacks.", "smug"]]];
// What Groot says, and what he hears.
type Talk = readonly (readonly [readonly [string, Feel], readonly [string, Feel]])[];
const ORDERS: Record<Member, Talk> = {
  planner: [[["Plan it. But quickly.", "proud"], ["Quickly is step nine.", "worried"]], [["Make me a list!", "proud"], ["Of lists? Yes, boss.", "happy"]]],
  reviewer: [[["Be strict. But nice.", "calm"], ["Pick one.", "smug"]], [["See anything?", "worried"], ["Your coffee is empty.", "smug"]]],
  researcher: [[["Dig here. No, here.", "proud"], ["That is your foot.", "worried"]], [["Find it! Whatever it is.", "proud"], ["On it, boss!", "happy"]]],
  builder: [[["Tall. But also short.", "proud"], ["Yes, boss. No, boss.", "worried"]], [["How long will it take?", "calm"], ["Five minutes.", "proud"]]],
  tester: [[["Do not break it.", "worried"], ["You had one wish.", "smug"]], [["Be careful with that.", "worried"], ["With what? Oops.", "surprised"]]],
};
const BONKS: Talk = [[["Again, with feeling.", "calm"], ["Yes, boss.", "sorry"]], [["It is only foam. Up you get.", "happy"], ["Ow. Thank you.", "worried"]], [["I am calm. This is my calm face.", "smug"], ["It is very calm, boss.", "worried"]]];
const COFFEES: Talk = [[["Still five minutes?", "smug"], ["A new five minutes.", "worried"]], [["Coffee?", "happy"], ["Behind you. On the pile.", "tired"]], [["I am only looking.", "calm"], ["You are breathing on it.", "smug"]]];
const NAPS: Talk = [[["Are you asleep?", "smug"], ["I rest my eyes.", "surprised"]], [["Wake up! No, wait. Sleep.", "worried"], ["Five more minutes.", "tired"]]];
const NIGHTS: Talk = [[["Go home. We live here.", "tired"], ["He means you. Good night.", "tired"]], [["Who left the light on?", "tired"], ["The one at the keyboard.", "smug"]]];
const PARTIES: Talk = [[["One off the board!", "proud"], ["High five!", "happy"]], [["Everybody dance!", "happy"], ["I know one move.", "proud"]]];
const CHESS: Talk = [[["Check.", "smug"], ["That is my sandwich.", "worried"]], [["Your move.", "calm"], ["It has been, since May.", "tired"]], [["The horse goes where?", "worried"], ["Wherever it wants.", "smug"]]];
const CHASES: Talk = [[["Come back here!", "surprised"], ["It is on my desk!", "surprised"]], [["He only wants to play!", "worried"], ["He ate my notes.", "sorry"]]];
const SNORES = ["Zzz... one more list...", "Zzz... line forty...", "Zzz... treasure...", "Zzz... more bricks...", "Zzz... good bug..."];

const ITEMS: Record<Member, Item> = { planner: "list", reviewer: "page", researcher: "bulb", builder: "brick", tester: "bug" };

// Each bank goes round, so that a line never comes twice in a row.
const turns = new Map<string, number>();
function next<T>(key: string, all: readonly T[]): T {
  const n = turns.get(key) ?? 0;
  turns.set(key, n + 1);
  return all[n % all.length]!;
}
const says = (name: string, bank: Bank, who: Member): Line => { const [words, feels] = next(`${name}:${who}`, bank[who]); return { who, says: words, feels }; };

export const PLAYS = {
  asked: "You press one",
  started: "One starts",
  handover: "One goes on with another's work",
  visit: "One has finished",
  race: "Two work at once",
  long: "It takes long",
  failed: "A run fails",
  stopped: "You stop one",
  orders: "Groot gives orders",
  party: "A task is finished",
  chess: "Quiet: chess",
  nap: "Quiet: a nap",
  escape: "Quiet: the bug is out",
  night: "Late at night",
} as const;
export type PlayName = keyof typeof PLAYS;
// The play for what happened to `who`. `other` is the one who worked before it, or works beside it. `team`: who is there at all.
export function playFor(name: PlayName, who: Member, team: readonly Member[], other?: Member): Play {
  const alone = (bank: Bank): Play => ({ name, lines: [says(name, bank, who)] });
  const withBoss = (boss: "coffee" | "hammer", talk: Talk, first?: Line): Play => {
    const [one, two] = next(`boss:${name}:${talk === ORDERS[who] ? who : ""}`, talk);
    return { name, boss, to: who, lines: [...(first ? [first] : []), { who: BOSS, says: one[0], feels: one[1] }, { who, says: two[0], feels: two[1] }] };
  };
  switch (name) {
    case "asked": return alone(ASKED);
    case "started": return alone(STARTED);
    // Groot looks in, every other time.
    case "long": return next("looksIn", [true, false]) ? withBoss("coffee", COFFEES) : alone(LONG);
    case "orders": return withBoss("coffee", ORDERS[who]);
    case "night": return withBoss("coffee", NIGHTS);
    case "party": return { ...withBoss("coffee", PARTIES), extra: "joy" };
    case "nap": return withBoss("coffee", NAPS, { who, says: SNORES[["planner", "reviewer", "researcher", "builder", "tester"].indexOf(who)]!, feels: "tired" });
    case "chess": {
      if (!other || other === who || !team.includes(other)) return alone(LONG);
      const [one, two] = next(name, CHESS);
      return { name, walker: who, to: other, extra: "chess", lines: [{ who, says: one[0], feels: one[1] }, { who: other, says: two[0], feels: two[1] }] };
    }
    // Only the tester has a bug that can get out.
    case "escape": {
      const to = team.filter((one) => one !== "tester").at(-1 - ((turns.get(name) ?? 0) % 3));
      if (!team.includes("tester") || !to) return alone(LONG);
      const [one, two] = next(name, CHASES);
      return { name, walker: "tester", to, item: "bug", extra: "chase", lines: [{ who: "tester", says: one[0], feels: one[1] }, { who: to, says: two[0], feels: two[1] }] };
    }
    case "stopped": return alone(STOPPED);
    // His hammer is of foam, and he helps up whom he hits.
    case "failed": return { ...withBoss("hammer", BONKS, says(name, FAILED, who)), isSmoking: true };
    case "handover":
      if (!other || other === who || !team.includes(other)) return { ...alone(STARTED), name: "started" };
      return { name, walker: other, to: who, item: ITEMS[other], lines: [says("gives", GIVES, other), says("takes", TAKES, who)] };
    case "race": {
      if (!other || other === who || !team.includes(other)) return { ...alone(STARTED), name: "started" };
      const [one, two] = next("race", RACES);
      return { name, lines: [{ who, says: one[0], feels: one[1] }, { who: other, says: two[0], feels: two[1] }] };
    }
    case "visit": {
      const there = VISITS[who].filter(([to]) => team.includes(to));
      if (there.length === 0) return alone(ENDED);
      // It says first that it has ended, and then goes to talk.
      const [to, one, two] = next(`visit:${who}`, there);
      return { name, walker: who, to, lines: [says("ended", ENDED, who), { who, says: one[0], feels: one[1] }, { who: to, says: two[0], feels: two[1] }] };
    }
  }
}

// When everything is, in seconds. Before a visit, a nap's end and the hammer, the first line is said alone. A blow takes its time.
const [SAY, WALK, BLOW] = [2.4, 1.6, 0.9];
export type Times = { lines: [from: number, to: number][]; leaves: number; arrives: number; goes: number; ends: number };
export function timesOf({ lines, walker, boss, name }: Play): Times {
  const before = (name === "visit" && walker) || name === "nap" || name === "failed" ? 1 : 0;
  const isMoving = walker !== undefined || boss !== undefined;
  const blow = boss === "hammer" ? BLOW : 0;
  const leaves = 0.3 + before * SAY;
  const arrives = isMoving ? leaves + WALK : 0.2;
  const at = lines.map((_, n): [number, number] => { const from = n < before ? 0.2 : arrives + blow + (n - before) * SAY; return [from, from + SAY - 0.15]; });
  const goes = at.at(-1)![1];
  return { lines: at, leaves, arrives, goes, ends: isMoving ? goes + WALK : goes + 0.2 };
}
