// Every component with its use, a sample and the call that draws it. The page draws them to be pressed, the guide as pictures.
import { LOOKS, type Kit } from "../kit";
import type { Demo } from "../kit/demo";
import type { Mood } from "../kit/motion";

export type Tried = { find: string; address: string; tab: "now" | "before" | "all"; page: number; isCallOpen: boolean; look: string };
// What a sample needs from the place that it stands in.
export type Page = {
  readonly now: Demo; readonly isOpen: boolean; tried: Tried; found: () => string[]; of: number;
  Box: (props: Record<string, unknown>) => unknown;
  sound: (mood: Mood, isAsked?: boolean) => void; set: (change: Partial<Demo>, heard?: Mood) => void; attempt: (change: Partial<Tried>, heard?: boolean) => void; toggle: () => void;
};

export type Piece = [name: string, use: string, make: (kit: Kit) => unknown, code: string];
export const piecesOf = (page: Page): Piece[] => [
  ["Button", "Starts something. Grows with its label.", (k) => k.line([k.button("b1", "Start", () => page.sound("hop"))]), `kit.button("start", "Start", onPress)`],
  ["Choice", "One of several. The one in use has a tick and the accent edge.", (k) => k.choice("c1", [[0.4, "Low"], [1, "Mid"], [1.8, "High"]] as const, page.now.volume, (volume) => page.set({ volume }, "comment")), `kit.choice("volume", [[0.4, "Low"], [1, "Mid"]], volume, onChoose)`],
  ["Setting", "Bright while on, grey while off.", (k) => [k.setting("s1", "A setting that is on", true, () => page.sound("hop")), k.setting("s2", "A setting that is off", false, () => page.sound("hop"))], `kit.setting("sounds", "The bot's sounds", isOn, onPress, choices)`],
  ["Arrow and refresh", "Icons that can be pressed, 24 by 24.", (k) => page.Box({ gap: 1, children: [k.arrow("a1", page.isOpen, page.toggle), k.refresh("r1", () => page.sound("work"))] }), `kit.arrow("fold", isOpen, onPress)\nkit.refresh("refresh", onPress)`],
  ["Tag", "Marks what comes first in a pane.", (k) => k.tag("Now"), `kit.tag("Now")`],
  ["Section", "A name, a count, and what it holds.", (k) => k.section("Waiting", k.words("Rows go here", { isMute: true }), { count: 2 }), `kit.section("Waiting", rows, { count: 2 })`],
  ["Row, the user's own", "The prompt's sign, and the band in looks that have one.", (k) => k.row({ key: "p1", id: "A-1", name: "A decision to make", state: "needs", line: "Say yes or no", isOwn: true, corner: "today", isUrgent: true, onPress: () => page.sound("hop") }), `kit.row({ key, id: "A-1", name, state: "needs",\n  line, isOwn: true, corner: "today", isUrgent: true, onPress })`],
  ["Row, any other", "Four blocks fill up as it moves on.", (k) => k.row({ key: "p2", id: "B-1", name: "Running on its own", state: "running", line: "Halfway there", progress: 2, onPress: () => page.sound("hop") }), `kit.row({ key, id: "B-1", name, state: "running",\n  line, progress: 2, onPress })`],
  ["Part and step", "What an open row adds.", (k) => [k.part("Why", "A label, with its text under it."), k.step("Done", true), k.step("Still open", false, "running")], `kit.part("Why", said)\nkit.step("Done", true)`],
  ["Say", "The bot speaks: an empty list, a first run, one question.", (k) => k.say("y1", "Nothing needs you. Enjoy the quiet.", "happy", k.button("y2", "Look again", () => page.sound("work", true))), `kit.say("empty", said, mood, buttons)`],
  ["Notice", "Stays until it is over. What happened, why, what to do.", (k) => [
    k.notice({ key: "n1", tone: "failed", problem: "The setting was not saved.", cause: "The file is locked.", fix: "Close it, then press the switch again.", onDismiss: () => page.sound("hop") }),
    k.notice({ key: "n2", tone: "warning", problem: "The list is 3 h old.", fix: "Check again to see what is new.", action: { label: "Check now", onPress: () => page.sound("work", true) } }),
    k.notice({ key: "n3", tone: "info", problem: "Checks stop at 20:00." }),
    k.notice({ key: "n4", tone: "done", problem: "All 18 tests pass." }),
  ], `kit.notice({ key, tone: "failed", problem, cause, fix,\n  action: { label: "Try again", onPress }, onDismiss })`],
  ["Blank", "Where a list would be: empty, loading, failed or done.", (k) => [
    k.blank({ key: "k1", kind: "empty", title: "No board yet.", hint: "A check writes the first one.", action: { label: "Check now", onPress: () => page.sound("work", true) } }),
    k.blank({ key: "k2", kind: "loading", title: "Checking your tickets.", hint: "This takes about a minute.", hasBot: true }),
  ], `kit.blank({ key, kind: "empty", title, hint,\n  action: { label: "Check now", onPress }, hasBot })`],
  ["Timeline", "What happened, the newest first. One drawing.", (k) => k.timeline([{ at: "14:20", said: "A-1 now needs you", ink: "accent", isNew: true }, { at: "14:05", said: "A-2: a check failed", ink: "bad", mark: "stop" }, { at: "11:30", said: "A-3 is done", ink: "go", mark: "tick" }]), `kit.timeline([{ at, said, ink, mark, isNew }, …])`],
  ["Menu", "More to do with a thing. It opens in place.", (k) => k.menu("m1", page.isOpen, page.toggle, [{ key: "m2", label: "Copy", onPress: () => page.sound("hop") }, { key: "m3", label: "Later", onPress: () => page.sound("hop") }]), `kit.menu("more", isOpen, onToggle, [{ key, label, onPress }])`],
  ["Splash", "The whole pane is on its way.", (k) => [k.splash("Groot", "Loading your board")], `kit.splash("Groot", "Loading your board")`],
  ["Skeleton and spinner", "Something is on its way.", (k) => [k.skeleton(2), k.spinner()], `kit.skeleton(2)\nkit.refresh("refresh", onPress, isBusy)`],
  ["Button, how it went", "A tick or a mark beside it, for a moment.", (k) => k.line([k.button("g1", "Saved", () => page.sound("hop"), { feedback: "done" }), k.button("g2", "Send", () => page.sound("hop"), { feedback: "failed" })]), `kit.button(key, "Saved", onPress, { feedback: "done" })`],
  ["Tally and checklist", "How many parts of a thing are done, and each of them. What is open says how it stands.", (k) => [k.tally(1, 3), k.checklist([{ said: "Build the list", note: "Being worked on, testing", isDone: false, state: "running" }, { said: "Agree on the words", note: "Waiting: Design to answer", isDone: false }, { said: "Draw it", note: "#12 merged", isDone: true }])], `kit.tally(done, of, note)\nkit.checklist([{ said, note, isDone, state }, …])`],
  ["Meter", "How much is used or done, always with its figure.", (k) => [k.meter("Context used", 0.62), k.meter("Tests", 0.9, { said: "18 of 20", state: "running" }), k.meter("Budget", 0.97, { state: "broken" })], `kit.meter("Context used", 0.62)\nkit.meter("Tests", 0.9, { said: "18 of 20", state: "running" })`],
  ["Folded line", "The whole pane, above the message box. It takes its slides in turn. With `track` the day lies under them, a block for each task, and the bot stands at the first that is not done.", (k) => k.folded("f1", [{ id: "A-1", name: "First", line: "The next thing to do", state: "needs", isOwn: true, corner: "today", isUrgent: true }, { id: "B-1", name: "Second", line: "Runs on its own", state: "running", progress: 2 }], page.now.mood, () => page.sound("hop"), { track: { done: 3, running: 1, broken: 1, needs: 2, waiting: 3 } }), `kit.folded("unfold", [{ id, name, line, state }, …], mood, onUnfold,\n  { track: { done, running, broken, needs, waiting } })`],
  ["Folded line, walking", "With `at`, the bot has the line under the words to itself and walks from end to end.", (k) => k.folded("f2", [{ id: "A-1", name: "First", line: "The next thing to do", state: "needs", isOwn: true, corner: "today", isUrgent: true }, { id: "B-1", name: "Second", line: "Runs on its own", state: "running", progress: 2 }], page.now.mood, () => page.sound("hop"), { at: Date.now() / 1000 }), `kit.folded("unfold", slides, mood, onUnfold,\n  { at: Date.now() / 1000 })`],
  ["Strip", "The top of a pane at half the height of the card, on a raised plate: what goes on, what comes next, and the one number that counts.", (k) => k.strip({ title: "Groot", mood: page.now.mood, head: "Good afternoon! 1 running", line: "Next: A-1 The next thing to do", count: { n: 3, label: "for you" } }), `kit.strip({ title, mood, head, line,\n  count: { n: 3, label: "for you" } })`],
  ["Field", "Words from the user. Enter sends them. An error takes the place of the hint, and says what to do.", (k) => [
    k.field({ key: "i1", label: "Address to check", placeholder: "https://example.com", value: page.tried.address, submitLabel: "Save", hint: "Press Enter to save it.", ...(/^https:\/\//.test(page.tried.address) ? {} : { error: "It must begin with https://" }), onSubmit: (address) => page.attempt({ address }) }),
    k.field({ key: "i2", label: "What happened", rows: 3, hint: "Shift and Enter begins a new line.", onSubmit: () => page.sound("hop") }),
  ], `kit.field({ key: "address", label: "Address to check", value,\n  placeholder: "https://example.com", submitLabel: "Save",\n  hint: "Press Enter to save it.", error, onSubmit })\nkit.field({ key, label: "What happened", rows: 3, onSubmit })`],
  ["Search", "Narrows a list while the user types, and says how much is left. Type here.", (k) => [k.search("i3", "Find a city", page.tried.find, (find) => page.attempt({ find }, false), { found: page.found().length, of: page.of }), k.words(page.found().join(", ") || "Try fewer letters.", { isMute: true })], `kit.search("find", "Find a city", text, onSearch,\n  { found: found.length, of: all.length })`],
  ["Select", "One of many. Up to four stand better as a choice, where all can be seen.", (k) => k.select("i4", "Look", LOOKS.map((one) => [one.key, one.label] as const), page.tried.look, (look) => page.attempt({ look })), `kit.select("look", "Look", [["airy", "Airy"], …], look, onChoose)`],
  ["Call", "A request to a service, or a tool that was called. Press its method to open it.", (k) => [
    k.call({ key: "q1", method: "GET", name: "/v1/status", state: "ok", status: "200", ms: 120, onPress: () => page.attempt({ isCallOpen: !page.tried.isCallOpen }), children: page.tried.isCallOpen ? k.indent(k.words("The answer stands here.", { wide: k.room - 24 })) : null }),
    k.call({ key: "q2", method: "Tool", name: "read_ticket", state: "running", onPress: () => page.sound("hop") }),
    k.call({ key: "q3", method: "POST", name: "/v1/orders", state: "failed", status: "No answer", ms: 10000, onPress: () => page.sound("hop") }),
  ], `kit.call({ key, method: "GET", name: "/v1/status", state: "ok",\n  status: "200", ms: 120, onPress, children })`],
  ["Code", "Coloured by its language in VS Code. It has no line numbers there, so say where it stands.", (k) => k.code("o1", 'const answer = await $.http.fetch(url);\nif (!answer.ok) throw new Error("No answer");', { language: "ts", title: "check.ts", note: "from line 12", onCopy: () => page.sound("hop") }), `kit.code("sample", source, { language: "ts", title: "check.ts",\n  note: "from line 12", onCopy })`],
  ["Diff", "What changed in a file, as git writes it, with its count in words.", (k) => k.diff("o2", "@@ -1,3 +1,3 @@\n const wait = 10;\n-const tries = 1;\n+const tries = 3;\n const ok = true;", { title: "check.ts" }), `kit.diff("change", gitDiff, { title: "check.ts", onCopy })`],
  ["Table", "To compare things. Figures stand at the right. In a narrow pane each row becomes a list.", (k) => k.table({ columns: [{ label: "Service" }, { label: "State" }, { label: "Time", isNumber: true }], rows: [["Website", { word: "Up", ink: "go", mark: "tick" }, "120 ms"], ["Payments", { word: "Down", ink: "bad", mark: "stop" }, "-"], ["Search", { word: "Slow", ink: "hold", mark: "pause" }, "1,840 ms"]] }), `kit.table({\n  columns: [{ label: "Service" }, { label: "State" },\n    { label: "Time", isNumber: true }],\n  rows: [["Website", { word: "Up", ink: "go", mark: "tick" }, "120 ms"]],\n  empty: "No services yet" })`],
  ["Names and values", "The facts of one thing.", (k) => k.pairs([["Address", "https://example.com/status"], ["State", { word: "Up", ink: "go", mark: "tick" }], ["Checked", "2 min ago"], ["Owner", ""]]), `kit.pairs([["Address", url], ["Checked", "2 min ago"]])`],
  ["Stats", "A few numbers that count, each with what it means.", (k) => k.stats([{ label: "Answer time", value: "120 ms", note: { word: "Faster", ink: "go", mark: "tick" } }, { label: "Up today", value: "99.9%", note: "since 00:00" }, { label: "Failed", value: "2", note: { word: "Look at it", ink: "bad", mark: "stop" } }]), `kit.stats([{ label: "Answer time", value: "120 ms",\n  note: { word: "Faster", ink: "go", mark: "tick" } }])`],
  ["Chart", "One figure over time. A gap is a time without a figure. It hears no mouse, so put a table beside it for exact figures.", (k) => k.chart({ label: "Answer time", say: (ms) => `${Math.round(ms)} ms`, limit: { label: "Slow from", value: 250 }, points: [140, 120, 180, null, 290, 160, 130, 120].map((value, at) => ({ at: `1${at}:00`, value })) }), `kit.chart({ label: "Answer time", say: (ms) => \`${"$"}{ms} ms\`,\n  points: [{ at: "10:00", value: 140 }, { at: "11:00", value: null }],\n  limit: { label: "Slow from", value: 250 } })`],
  ["Tabs", "The parts of a pane, one at a time. The one in use is bold and has a bar.", (k) => [k.tabs("w1", [["now", "Now", 3], ["before", "Before", 12], ["all", "All"]] as const, page.tried.tab, (tab) => page.attempt({ tab })), k.words(`Here stands: ${page.tried.tab}`, { isMute: true })], `kit.tabs("view", [["now", "Now", 3], ["all", "All"]], view, onChoose)`],
  ["Crumbs", "Where the user is, and the way back.", (k) => k.crumbs("w2", [["home", "Services"], ["eu", "Europe"], ["web", "Website"]], () => page.sound("hop")), `kit.crumbs("path", [["home", "Services"], ["web", "Website"]], onGo)`],
  ["Pages", "A long list in parts.", (k) => k.pages("w3", page.tried.page, 3, (to) => page.attempt({ page: to })), `kit.pages("page", at, of, onGo)`],
];

// The components by what they are for, in the order of the page.

export const GROUPS: [string, string, string[]][] = [
  ["Press and choose", "What the user can press.", ["Button", "Button, how it went", "Choice", "Setting", "Arrow and refresh", "Menu"]],
  ["Lists", "What a pane is made of.", ["Row, the user's own", "Row, any other", "Part and step", "Tally and checklist", "Section", "Tag", "Strip", "Folded line, walking", "Folded line"]],
  ["Messages", "What the user should know.", ["Notice", "Blank", "Say", "Timeline"]],
  ["Progress", "How far something is.", ["Meter", "Skeleton and spinner", "Splash"]],
  ["Forms", "What the user types or picks. VS Code draws these in the colours of its theme, not of the look.", ["Field", "Search", "Select"]],
  ["Code and calls", "Code, what changed in it, and what was asked of a service or a tool.", ["Call", "Code", "Diff"]],
  ["Data", "Facts and figures.", ["Table", "Names and values", "Stats", "Chart"]],
  ["Ways through", "From one part of a pane to another.", ["Tabs", "Crumbs", "Pages"]],
];
