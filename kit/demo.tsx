import type { RenderChildren } from "claude-code";
import type { Kit } from "./components";
import { LOOKS } from "./looks";
import { LAB, type Experiment } from "./lab";
import { JOYS, STANDING, type Mood } from "./motion";

// One pane that uses every component. The gallery in VS Code draws this, and a test keeps it within the limits.
export type Demo = { look: string; open: string; isOn: boolean; volume: number; mood: Mood; isSettingsOpen: boolean; isStill?: boolean; lab?: Experiment; hasNews?: boolean; isFolded?: boolean; isMenuOpen?: boolean; tab?: DemoTab; find?: string; note?: string; page?: number; isCallOpen?: boolean };
export type DemoTab = "forms" | "data" | "code";
const FRUIT = ["Apple", "Banana", "Cherry", "Grape", "Mango", "Orange"];
export const DEMO: Demo = { look: "airy", open: "", isOn: true, volume: 1, mood: "watch", isSettingsOpen: true };
export const MOODS: readonly Mood[] = [...JOYS, ...STANDING];

export function demo(kit: Kit, now: Demo, set: (change: Partial<Demo>, sound?: Mood) => unknown): RenderChildren {
  const open = (key: string) => () => set({ open: now.open === key ? "" : key }, "hop");
  const parts = (key: string) =>
    now.open === key ? [kit.part("Why", "An open row says why it is here."), kit.step("A step that is done", true), kit.step("A step still open", false, "running")] : null;
  return [
    kit.card({
      title: "Kit",
      note: "just now",
      greeting: "Good morning!",
      mood: now.mood,
      caption: now.mood,
      next: { label: "Needs you", said: "A-1  Pick a look and a mood", isHot: true },
      stand: { label: "Today", lines: ["1 running · 1 waiting", "Done: 3"] },
    }),
    kit.strip({ title: "Kit", mood: now.mood, head: "Good morning! 1 running", line: "Next: A-1 Pick a look and a mood", count: { n: 3, label: "for you" } }),
    kit.line([kit.tag("Now"), kit.refresh("refresh", () => set({ mood: "work" }, "work"))]),
    kit.row({
      key: "row-1", id: "A-1", name: "The one thing in focus", state: "ready", line: "Bold, in full, with its button", isOwn: true, isFocus: true, corner: "today", isUrgent: true,
      onPress: open("row-1"),
      children: [kit.indent(kit.button("start-1", "Start", () => set({ mood: "cheer" }, "cheer"))), parts("row-1")],
    }),
    kit.section(
      "Then",
      [
        kit.row({ key: "row-2", id: "A-2", name: "Something broke", state: "broken", line: "Fix the failed check", isOwn: true, onPress: open("row-2"), children: parts("row-2") }),
        kit.row({ key: "row-3", id: "A-3", name: "A decision to make", state: "needs", line: "Say yes or no", isOwn: true, corner: "02-01", onPress: open("row-3"), children: parts("row-3") }),
      ],
      { count: 2 },
    ),
    kit.section(
      "News",
      kit.reveal(() => [
        kit.row({ key: "row-7", id: "C-1", name: "Came in just now", state: "waiting", line: "New on the list", progress: 1, change: now.hasNews ? "new" : undefined, onPress: open("row-7"), children: kit.reveal(() => parts("row-7")) }),
        kit.row({ key: "row-8", id: "C-2", name: "Moved on", state: "running", line: "From one block to three", progress: 3, was: now.hasNews ? 1 : 3, change: now.hasNews ? "updated" : undefined, onPress: open("row-8"), children: kit.reveal(() => parts("row-8")) }),
        kit.timeline([
          { at: "14:20", said: "C-1 came in", ink: "fresh", mark: "spark", isNew: now.hasNews },
          { at: "14:05", said: "C-2 is in review", ink: "hold", isNew: now.hasNews },
          { at: "11:30", said: "B-9 is done", ink: "go", mark: "tick" },
        ]),
        kit.menu("menu", now.isMenuOpen === true, () => set({ isMenuOpen: !now.isMenuOpen }, "hop"), [
          { key: "menu-news", label: now.hasNews ? "Mark read" : "Show news", onPress: () => set({ hasNews: !now.hasNews }, now.hasNews ? "hop" : "task") },
          { key: "menu-later", label: "Later", onPress: () => set({ isMenuOpen: false }, "hop") },
        ]),
      ]),
      { count: 2, news: now.hasNews ? 2 : 0, isFolded: now.isFolded, onFold: () => set({ isFolded: !now.isFolded }, "hop"), summary: "C-1, C-2" },
    ),
    kit.section(
      "Others",
      [
        kit.row({ key: "row-4", id: "B-1", name: "Running on its own", state: "running", line: "Halfway there", progress: 2, onPress: open("row-4"), children: parts("row-4") }),
        kit.row({ key: "row-5", id: "B-2", name: "Held by another", state: "held", line: "Starts after B-1", progress: 1, onPress: open("row-5"), children: parts("row-5") }),
        kit.row({ key: "row-6", id: "B-3", name: "Nearly done", state: "waiting", line: "Only the last check is left", progress: 4, onPress: open("row-6"), children: parts("row-6") }),
      ],
      { count: 3 },
    ),
    kit.notice({
      key: "old", tone: "warning", problem: "The list is 3 h old.", fix: "Check again to see what is new.",
      action: { label: "Check now", onPress: () => set({ mood: "work" }, "work") },
    }),
    kit.section("Team", kit.team("team", [
      { id: "planner", name: "Planner", said: "Planning", act: "work" },
      { id: "reviewer", name: "Reviewer", said: "finds bugs", act: "rest" },
      { id: "researcher", name: "Researcher", said: "Finished", act: "done", age: 5 },
      { id: "builder", name: "Builder", said: "Building", act: "work" },
      { id: "tester", name: "Tester", said: "Needs you", act: "stuck" },
    ], "Tester needs you: answer in the chat.", () => set({}, "hop"))),
    kit.section("Later", kit.blank({ key: "later", kind: "empty", title: "Nothing planned yet.", hint: "What you put off is kept here." })),
    kit.meter("Context used", 0.62),
    kit.say("hello", "Nothing else is open. Shall I look for something new?", now.mood, kit.button("look-new", "Look", () => set({ mood: "think" }))),
    kit.section(
      "Settings",
      now.isSettingsOpen
        ? [
            kit.setting(
              "sounds", "The bot's sounds", now.isOn, () => set({ isOn: !now.isOn }, "hop"),
              now.isOn ? kit.choice("volume", [[0.4, "Low"], [1, "Mid"], [1.8, "High"]] as const, now.volume, (volume) => set({ volume }, "comment")) : null,
            ),
            kit.setting("motion", "The bot moves", !now.isStill, () => set({ isStill: !now.isStill }, "hop")),
            kit.words("Lab: how it shows and moves"),
            kit.choice("lab", (Object.keys(LAB) as Experiment[]).map((one) => [one, LAB[one].label] as const), now.lab ?? "standard", (lab) => set({ lab, hasNews: true }, "hop")),
            kit.words("Look"),
            kit.choice("look", LOOKS.map((one) => [one.key, one.label] as const), now.look, (look) => set({ look }, "hop")),
            kit.words("Mood"),
            kit.choice("mood", MOODS.map((one) => [one, one] as const), now.mood, (mood) => set({ mood }, mood)),
          ]
        : kit.words(`Sounds ${now.isOn ? "on" : "off"}`, { isMute: true }),
      { action: kit.arrow("settings", now.isSettingsOpen, () => set({ isSettingsOpen: !now.isSettingsOpen }, "hop")) },
    ),
    kit.section("More parts", [
      kit.tabs("tab", [["forms", "Forms"], ["data", "Data"], ["code", "Code", 2]] as const, now.tab ?? "forms", (tab) => set({ tab }, "hop")),
      kit.reveal(() => more(kit, now, set)),
    ]),
    kit.link("about", "Design system", () => set({}, "hop"), "out"),
  ];
}

// The parts with a tab each, so that the sample pane stays well within what VS Code draws.
function more(kit: Kit, now: Demo, set: (change: Partial<Demo>, sound?: Mood) => unknown): RenderChildren {
  const find = (now.find ?? "").trim().toLowerCase();
  const found = FRUIT.filter((one) => one.toLowerCase().includes(find));
  if (now.tab === "data")
    return [
      kit.crumbs("path", [["home", "Services"], ["eu", "Europe"], ["web", "Website"]], () => set({}, "hop")),
      kit.stats([{ label: "Answer time", value: "120 ms", note: { word: "Faster", ink: "go", mark: "tick" } }, { label: "Up today", value: "99.9%" }, { label: "Failed", value: "2", note: { word: "Look at it", ink: "bad", mark: "stop" } }]),
      kit.chart({ label: "Answer time", say: (ms) => `${Math.round(ms)} ms`, limit: { label: "Slow from", value: 250 }, points: [140, 120, 180, null, 290, 160, 130, 120].map((value, at) => ({ at: `1${at}:00`, value })) }),
      kit.table({ columns: [{ label: "Service" }, { label: "State" }, { label: "Time", isNumber: true }], rows: [["Website", { word: "Up", ink: "go", mark: "tick" }, "120 ms"], ["Payments", { word: "Down", ink: "bad", mark: "stop" }, "-"]] }),
      kit.pairs([["Address", "https://example.com/status"], ["Checked", "2 min ago"]]),
      kit.pages("page", now.page ?? 1, 3, (page) => set({ page }, "hop")),
    ];
  if (now.tab === "code")
    return [
      kit.call({ key: "call-1", method: "GET", name: "/v1/status", state: "ok", status: "200", ms: 120, onPress: () => set({ isCallOpen: !now.isCallOpen }, "hop"), children: now.isCallOpen ? kit.reveal(() => kit.indent(kit.words("The answer stands here.", { wide: kit.room - 24 }))) : null }),
      kit.call({ key: "call-2", method: "POST", name: "/v1/orders", state: "failed", status: "No answer", ms: 10000, onPress: () => set({}, "hop") }),
      kit.code("code", 'const answer = await $.http.fetch(url);\nif (!answer.ok) throw new Error("No answer");', { language: "ts", title: "check.ts", note: "from line 12", onCopy: () => set({}, "hop") }),
      kit.diff("diff", "@@ -1,2 +1,2 @@\n const wait = 10;\n-const tries = 1;\n+const tries = 3;", { title: "check.ts" }),
    ];
  return [
    kit.search("find", "Find a fruit", now.find ?? "", (text) => set({ find: text }), { found: found.length, of: FRUIT.length }),
    kit.words(found.join(", ") || "Try fewer letters.", { isMute: true }),
    kit.field({ key: "note", label: "Address to check", placeholder: "https://example.com", value: now.note ?? "", hint: "Press Enter to save it.", ...(now.note && !/^https:\/\//.test(now.note) ? { error: "It must begin with https://" } : {}), submitLabel: "Save", onSubmit: (note) => set({ note }, "hop") }),
    kit.field({ key: "long", label: "What happened", rows: 3, onSubmit: () => set({}, "hop") }),
    kit.select("fruit", "Look", LOOKS.map((one) => [one.key, one.label] as const), now.look, (look) => set({ look }, "hop")),
  ];
}
