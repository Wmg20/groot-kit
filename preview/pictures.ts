// The pictures in the guide. In a chapter, <!-- picture: name --> stands for one. Diagrams are plain HTML in the colours of the page;
// panes and components are drawn by the kit itself, once for the dark page and once for the light one, so they are always as it is now.
import { bot, createKit, frame, lookOf, SHAPES, type Kit, type Look } from "../kit";
import { DEMO } from "../kit/demo";
import { ACTIVITY, type Mood } from "../kit/motion";
import { Box, Button, Code, Drawn, drawn, Fragment, h, Input, Markdown, moving, Select, Svg, Text } from "./paper";
import { GROUPS, piecesOf } from "./pieces";

Object.assign(globalThis, { h, Fragment });
const esc = (said: string) => said.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/`([^`]+)`/g, "<code>$1</code>");
const nothing = () => undefined;

// --- Diagrams
type Step = [name: string, what?: string];
const figure = (inside: string, said: string, kind = "") => `<figure class="pic ${kind}">${inside}${said ? `<figcaption>${esc(said)}</figcaption>` : ""}</figure>`;
const box = ([name, what]: Step, isMain = false) => `<div class="node${isMain ? " main" : ""}"><b>${esc(name)}</b>${what ? `<span>${esc(what)}</span>` : ""}</div>`;
// One thing after the other. `back` leads from the last to the first. The one at `main` is yours.
const flow = (said: string, steps: Step[], { back = "", main = -1 } = {}) =>
  figure(`<div class="flow">${steps.map((one, k) => box(one, k === main)).join('<i class="to" aria-hidden="true"></i>')}</div>${back ? `<p class="again">${esc(back)}</p>` : ""}`, said);
// Below each other, each on top of the next.
const layers = (said: string, steps: Step[], main = -1) => figure(`<div class="layers">${steps.map((one, k) => box(one, k === main)).join('<i class="down" aria-hidden="true"></i>')}</div>`, said);
// Who says what to whom, from the top down.
const talk = (said: string, who: string[], lines: [from: number, to: number, what: string, isAnswer?: boolean][]) =>
  figure(`<div class="talk" style="--n:${who.length}"><div class="who">${who.map((one) => `<b>${esc(one)}</b>`).join("")}</div>${lines.map(([from, to, what, isAnswer]) => {
    const left = Math.min(from, to), right = Math.max(from, to), n = who.length;
    const place = from === to ? `margin-left:${(from / n) * 100}%;width:${100 / n}%` : `margin-left:${((left + 0.5) / n) * 100}%;width:${((right - left) / n) * 100}%`;
    const way = from === to ? "self" : to > from ? "right" : "left";
    return `<p class="${way}${isAnswer ? " answer" : ""}" style="${place}"><span class="sr">${esc(who[from]!)}${from === to ? "" : ` to ${esc(who[to]!)}`}: </span>${esc(what)}</p>`;
  }).join("")}</div>`, said);

// --- What the kit draws
const WIDTH = 380;
const inLook = (key: string, draw: (kit: Kit, look: Look) => unknown, options: object = {}, width = WIDTH) => {
  const look = lookOf(key);
  return drawn(draw(createKit({ Box, Button, Code, Input, Markdown, Select, Svg } as never, look, width, { isStill: true, shape: "prompt", ...options }), look));
};
const both = (make: (key: string) => string) => `<div class="dark">${make("classic")}</div><div class="light">${make("paper")}</div>`;
const pane = (title: string, inside: string, width = WIDTH) => `<div class="pane" style="max-width:${width + 30}px"><b>${title}</b><div>${inside}</div></div>`;
const kitPane = (title: string, draw: (kit: Kit, look: Look) => unknown, options?: object) => both((key) => pane(title, inLook(key, draw, options)));
const side = (...all: [name: string, inside: string][]) => `<div class="side">${all.map(([name, inside]) => `<div><p>${esc(name)}</p>${inside}</div>`).join("")}</div>`;

const bots = (all: [name: string, what: string, mood: Mood, options?: object][], isAlive = false) =>
  `<div class="bots">${all.map(([name, what, mood, options = {}]) => `<div>${both((key) => {
    const draw = () => Svg({ width: 150, alt: "", source: frame(150, 76, bot(lookOf(key), 43, 24, mood, { shape: "prompt", isStill: !isAlive, hasFlag: mood === "done", ...options })) }).html;
    return isAlive ? moving(draw) : draw();
  })}<b>${name}</b><span>${what}</span></div>`).join("")}</div>`;

const task = (kit: Kit, change: object = {}) => kit.row({ key: "r1", id: "T-1", name: "Fix the export", state: "needs", line: "Table or plain text?", isOwn: true, onPress: nothing, ...change } as never);
const more = (kit: Kit) => kit.row({ key: "r2", id: "T-2", name: "Slow search", state: "running", line: "The cause is found", progress: 2, onPress: nothing } as never);

const water = (n: number, note = "") => pane("Water", drawn(Box({ flexDirection: "column", gap: 1, children: [
  Text({ bold: true, children: n === 1 ? "1 glass" : `${n} glasses` }),
  note ? Text({ children: note }) : null,
  Box({ gap: 1, children: [Button({ label: "One more" }), Button({ label: "Start again" })] }),
] })), 220);

const CHECKS = [140, 120, 180, 150, 290, 160, 130, 124];
const pictures: Record<string, () => string> = {
  window: () => figure(`<div class="window"><div class="files"><b>Your files</b><i></i><i></i><i></i></div><div class="chat"><b>The chat</b><p class="own">Fix the export</p><p>I'll look at it. First I need to read the file.</p><p class="line">Above the message box: one line, always in sight</p><p class="own box">The message box</p></div>${pane("A pane", '<p>This part is yours. Groot draws its list of tasks here.</p>', 190)}</div>`, "Where a plugin can show itself in VS Code: in a pane beside the chat, and on a line above the message box."),
  turn: () => talk("One turn. It took two trips to Claude, because Claude had to see the file first.", ["You", "Claude Code", "Claude"], [
    [0, 1, "Why does the export fail?"], [1, 2, "your message"], [2, 1, "please read export.ts", true], [1, 1, "reads the file"], [1, 2, "here is the file"], [2, 1, "the date is missing", true], [1, 0, "shows the answer", true]]),
  loop: () => flow("The circle that every pane with a button goes round.", [["A press", "the user clicks One more"], ["Your function", "works out 2 + 1"], ["The state", "`glasses` is now 3"], ["The pane", "is drawn again with 3"]], { back: "and waits for the next press", main: 1 }),
  water: () => figure(side(["When it opens", water(2)], ["After one press", water(3)]), "What you will have built: about how it looks in VS Code."),
  life: () => flow("The life of a plugin in one chat.", [["Loading", "`register` says what it wants to hear"], ["Start", "`session.start`: read what was saved, begin the clocks"], ["At work", "events come in, the pane is drawn"]], { back: "/reload-plugins begins again at the left; the state stays" }),
  next: () => figure(`<div class="stairs">${[["The event", "Claude wants to run `rm old.txt`"], ["Your hook", "looks at it, then calls `next(e)`"], ["Another plugin", "looks at it, then calls `next(e)`"], ["Claude Code", "runs the command"]].map((one, k) => `<div style="--k:${k}">${box(one as Step, k === 1)}</div>`).join("")}</div><p class="again">The answer comes back up the same stairs, and each step sees it on the way</p>`, "An event goes down the stairs. Whoever doesn't call `next` stops it there."),
  boxes: () => figure(`<div class="nest"><p>Box, column, gap 1, padding 1</p><div><p>Text, bold</p><b>Title</b></div><div><p>Box, row, space-between</p><div class="ends"><span>left</span><span>right</span></div></div></div>`, "The same code, with its boxes made visible."),
  cases: () => figure(side(
    ["Not loaded yet", kitPane("Tasks", (k) => k.skeleton(2))],
    ["Nothing there", kitPane("Tasks", (k) => k.blank({ key: "b", kind: "empty", title: "No tasks yet.", hint: "Ask Claude to plan one." }))],
    ["Something there", kitPane("Tasks", (k) => [task(k), more(k)])],
    ["It failed", kitPane("Tasks", (k) => k.notice({ key: "n", tone: "failed", problem: "The tasks could not be read.", cause: "The file is locked.", fix: "Close it, then try again.", action: { label: "Try again", onPress: nothing } }))],
    ["Old", kitPane("Tasks", (k) => [k.notice({ key: "n", tone: "warning", problem: "This list is 3 h old.", action: { label: "Check now", onPress: nothing } }), task(k)])],
  ), "One pane, five cases. All of these were drawn by the kit."),
  status: () => figure(kitPane("Service status", (k) => [
    k.line([k.tag("Service status"), k.refresh("r", nothing)]),
    k.tabs("t", [["now", "Now"], ["before", "Before", 8]] as const, "now", nothing),
    k.call({ key: "c", method: "GET", name: "www.githubstatus.com/api/v2/status.json", state: "ok", status: "All Systems Operational", ms: 124, onPress: nothing }),
    k.chart({ label: "Answer time", say: (ms) => `${Math.round(ms)} ms`, points: CHECKS.map((value, at) => ({ at: `1${at}:00`, value })) }),
    k.field({ key: "a", label: "Address to check", value: "https://www.githubstatus.com/api/v2/status.json", hint: "Press Enter to save it.", submitLabel: "Save", onSubmit: nothing }),
  ]), "The pane that this code draws, with sample figures."),
  fetching: () => flow("Fetching and drawing never meet. They only share the state.", [["Who starts it", "a clock, or a press"], ["Who fetches", "a function of yours"], ["Where it waits", "the state"], ["Who shows it", "the pane"]], { main: 1 }),
  news: () => flow("How news can reach a pane, with a file in between.", [["A clock", "ticks"], ["A script", "asks the service"], ["A small file", "holds the answer"], ["The plugin", "reads and checks it"], ["The panel", "shows it"]], { main: 3 }),
  mcp: () => talk("Claude never talks to the calendar itself. It only says what it would like to have done.", ["Claude", "Claude Code", "Calendar server"], [
    [1, 2, "what can you do?"], [2, 1, "I have a tool: list_events", true], [1, 0, "you may use list_events"], [0, 1, "list_events for Friday"], [1, 2, "list_events for Friday"], [2, 1, "dentist, 15:00", true], [1, 0, "dentist, 15:00", true]]),
  request: () => {
    const lines = (all: [string, string][]) => `<dl class="wire">${all.map(([said, what]) => `<div><dt>${esc(said)}</dt><dd>${what}</dd></div>`).join("")}</dl>`;
    return figure(side(
      ["You send", lines([["GET /api/v2/status.json", "what you want"], ["Host: www.githubstatus.com", "from whom"], ["Accept: application/json", "a header: in what form"]])],
      ["You get back", lines([["200 OK", "the status: how it went"], ["Content-Type: application/json", "a header: what it is"], ['{ "status": { … } }', "the body: the data"]])],
    ), "A request and its answer, cut down to the lines that matter.");
  },
  answers: () => figure(side(
    ["200: all is well", kitPane("Status", (k) => k.call({ key: "c", method: "GET", name: "/v1/status", state: "ok", status: "200", ms: 120, onPress: nothing }))],
    ["fetch threw: nobody answered", kitPane("Status", (k) => [k.call({ key: "c", method: "GET", name: "/v1/status", state: "failed", status: "No answer", ms: 10000, onPress: nothing }), k.notice({ key: "n", tone: "failed", problem: "The service did not answer.", fix: "Check your network, then try again.", action: { label: "Try again", onPress: nothing } })])],
    ["401: the key is wrong", kitPane("Status", (k) => k.notice({ key: "n", tone: "warning", problem: "The service refused the key.", fix: "Enter it again in the plugin's settings." }))],
  ), "Three endings of the same request, and what the user should see."),
  layers: () => layers("Each layer only uses the ones above it.", [["Tokens", "sizes, fonts and space: `kit/tokens.ts`"], ["Looks", "twelve sets of colours: `kit/looks.ts`"], ["Drawings", "words, icons and shapes as pictures: `kit/draw.ts`"], ["Components", "button, row, table, notice: `kit/components.tsx`"], ["Your pane", "components on a sheet"]], 4),
  small: () => figure(kitPane("My pane", (k) => [k.tag("Now"), k.row({ key: "a1", id: "A-1", name: "Fix the check", state: "broken", line: "One test fails", isOwn: true, onPress: nothing }), k.section("Settings", k.setting("sounds", "Sounds", true, nothing))]), "What those few lines draw."),
  looks: () => figure(`<div class="side">${["classic", "airy", "paper", "terminal"].map((key) => { const look = lookOf(key); if (look.key !== key) throw new Error(`No look "${key}"`); return `<div><p>${look.label}</p><div class="pane own" style="--strong:${look.ink.strong};--text:${look.ink.text};--mute:${look.ink.mute};--line:${look.ink.line};--id:${look.ink.id};background:${look.back};max-width:410px"><div>${inLook(key, (k) => [task(k), more(k)])}</div></div></div>`; }).join("")}</div>`, "The same two rows in four of the twelve looks. Not a line of the pane was changed."),
  states: () => figure(kitPane("Six states", (k) => ([["needs", "Table or plain text?"], ["broken", "One test fails"], ["ready", "You can try it"], ["running", "The cause is found"], ["held", "Waits for T-2"], ["waiting", "Starts after T-1"]] as const).map(([state, line], n) => k.row({ key: state, id: `T-${n + 1}`, name: ["Fix the export", "Dates in the list", "New icons", "Slow search", "Print view", "Tidy up"][n], state, line, isOwn: n < 3, ...(state === "running" ? { progress: 2 } : {}), onPress: nothing } as never))), "The six states, from the one that is most urgent for you to the least."),
  views: () => figure(side(...(["expanded", "compact", "minimal"] as const).map((view): [string, string] => [view, kitPane("Tasks", (k) => [task(k), more(k)], { style: { view } })])), "The setting `view`, with the same two tasks."),
  moods: () => figure(bots([["sleep", "Nothing to do", "sleep"], ["think", "Claude thinks", "think"], ["work", "Claude uses a tool", "work"], ["watch", "Something runs in the background", "watch"], ["knock", "Claude needs your permission", ACTIVITY.permission], ["alarm", "Something failed", "alarm"], ["done", "Finished", "done"]], true), "What the bot does for each thing that Claude can be doing."),
  shapes: () => figure(bots(SHAPES.map(([shape, name]) => [name, "", "watch", { shape }])), "All nine, watching."),
  dog: () => figure(bots([["Stands", "work: on its way", "work", { shape: "dog" }], ["Sits", "watch: looks round", "watch", { shape: "dog" }], ["Lies", "sleep: chin on its paws", "sleep", { shape: "dog" }]], true), "The dog's three poses."),
  wave: () => figure(`<div class="waves">${([["Low", 2, 14], ["High", 6, 14], ["Quiet", 6, 5]] as const).map(([name, n, tall]) => `<div><svg viewBox="0 0 160 40" role="img" aria-label="A ${name.toLowerCase()} tone"><path fill="none" stroke="var(--orange)" stroke-width="2" d="M${Array.from({ length: 81 }, (_, x) => `${x * 2} ${(20 - Math.sin((x / 80) * n * 2 * Math.PI) * tall).toFixed(1)}`).join("L")}"/></svg><p>${name}</p></div>`).join("")}</div>`, "More waves in the same time sound higher. Smaller waves sound quieter."),
  event: () => layers("From an event to the bot that walks, in five steps.", [["`turn.start`", "Claude Code says: Claude has begun"], ["`busy` becomes true", "a hook of Groot changes one atom"], ["The panel is drawn again", "because it had read `busy`"], ["`moodOf(…)` says \"work\"", "one function looks at all that is known, and decides"], ["`kit.strip({ mood: \"work\" })`", "the kit draws the bot as it walks"]]),
  parts: () => flow("The skill, the agents and the panel never talk to each other. They meet at the board and in the plans.", [["Planner", "a skill: writes the plan and saves the board"], ["The board", "lines of text, one for each task"], ["The panel", "a hook: reads it and shows it"]], { back: "the agents read the plan and do the work; the board says how far they are", main: 1 }),
  system: () => {
    const band = (name: string, steps: Step[], kind = "") => `<div class="band ${kind}"><p>${esc(name)}</p><div>${steps.map((one) => box(one)).join("")}</div></div>`;
    const down = (said: string) => `<p class="says"><i class="down" aria-hidden="true"></i>${esc(said)}</p>`;
    return figure(`<div class="map">${band("Who starts something", [["You", "press or type"], ["Claude", "calls a tool"], ["A clock", "ticks"]])}${down("an event")}${band("Groot decides", [["Hooks", "what has changed?"], ["Tools", "`board`, `space`, `send`"]], "main")}<p class="reads"><i class="to both" aria-hidden="true"></i>saves and reads</p>${band("Kept on disk", [["The store", "board, settings"], ["The space", "plans, older boards"]], "disk")}${down("writes what changed")}${band("The state", [["Atoms", "all that the panel shows"]])}${down("draws it again")}${band("What you see", [["The panel", "tasks, agents, settings"], ["The bot", "its mood says how things stand"]])}</div>`, "The whole of Groot. Events go down the left side. Hooks and tools save and read; the panel never does.");
  },
  saving: () => talk("From your request to a task on the screen.", ["You", "Claude", "Groot", "Disk"], [
    [0, 1, "plan: Fix the export"], [1, 2, "`space`: where are the papers?"], [2, 1, "the folder, and the open tasks", true], [1, 3, "writes plan.md"], [1, 2, "`board`: all tasks"], [2, 2, "checks the list"], [2, 3, "copies the old, saves the new"], [2, 1, "saved", true], [2, 0, "the panel shows T-1", true],
  ]),
  pressing: () => talk("Groot prepares the words. You send them.", ["You", "Groot", "Claude"], [[0, 1, "press Start on T-1"], [1, 0, "the words are in the message box", true], [0, 2, "Enter"], [2, 1, "a turn begins"], [1, 1, "the bot thinks"], [2, 1, "the turn is over"], [1, 0, "the panel is read again", true]]),
  outside: () => talk("A review on another tool. It can read this project, but not its secrets in .env, and it can't write.", ["Claude", "Groot", "Codex"], [[0, 1, "`send`: review my change"], [1, 1, "did the user allow it?"], [1, 2, "tries the guard: can it write?"], [2, 1, "no, as it should be", true], [1, 2, "the change, to read only"], [1, 0, "it is at work", true], [2, 1, "the report", true], [1, 0, "the report, as a new message"]]),
  release: () => flow("No step can be skipped, and the last one needs your yes.", [["Test copy", "the change is made here"], ["Checks", "types, tests, and is it put together well"], ["You try it", "and say yes"], ["Release", "a script copies it over and locks it"]], { main: 2, back: "if it turns out badly, the script puts the last version back" }),
  panel: () => figure(kitPane("Groot", (k) => [k.strip({ title: "Groot", mood: "knock", head: "1 needs you", line: "Next: T-1 Table or plain text?", count: { n: 1, label: "for you" } }), k.line([k.tag("Now"), k.refresh("r", nothing)]), task(k, { isFocus: true, corner: "today", isUrgent: true }), k.section("Running", more(k), { count: 1 })]), "Groot's panel, made of six components: strip, tag, refresh, two rows and a section."),
  helper: () => talk("An agent reads fifty files so that your chat doesn't have to.", ["Your chat", "The agent"], [[0, 1, "which files still use the old date format?"], [1, 1, "reads 50 files"], [1, 1, "notes what it finds"], [1, 0, "three files: a.ts, b.ts, c.ts", true]]),
  testing: () => flow("What every test does.", [["Set the stage", "the store has 2 glasses"], ["Do something", "press One more"], ["Look", "does it say 3 glasses?"]]),
  halves: () => talk("The page can't open a file, so it asks.", ["The page", "extension.js", "VS Code"], [[0, 1, "message: count"], [1, 2, "which files are open?"], [2, 1, "4 of them", true], [1, 0, "message: files, 4", true], [0, 0, "writes: 4 open files"]]),
};

const page = {
  now: { ...DEMO, mood: "watch" as Mood }, isOpen: true, tried: { find: "l", address: "http://example.com", tab: "now" as const, page: 1, isCallOpen: false, look: "airy" },
  found: () => ["Berlin", "Delhi", "Lagos", "Lima", "London"], of: 8, Box, sound: nothing, set: nothing, attempt: nothing, toggle: nothing,
};
const pieces = piecesOf(page);
export const groups = GROUPS;
export const pieceOf = (name: string) => {
  const found = pieces.find(([one]) => one === name);
  if (!found) throw new Error(`No component sample "${name}"`);
  return { use: found[1], code: found[3] };
};
export function pictureOf(name: string): string {
  if (name.startsWith("piece ")) {
    const [, , make] = pieces.find(([one]) => one === name.slice(6))!;
    return `<div class="piece">${both((key) => inLook(key, (kit) => Box({ flexDirection: "column", gap: 0.5, children: make(kit) })))}</div>`;
  }
  const draw = pictures[name];
  if (!draw) throw new Error(`The guide asks for the picture "${name}", and there is none`);
  return draw();
}
export const pictureNames = Object.keys(pictures);
export { Drawn };
