import { Box, Button, Code, Fragment, drawnAs, h, Input, Markdown, play, Select, setMoving, Svg, swap } from "./elements";
import { CAST, type Play, playFor, type PlayName, PLAYS, timesOf, type Act, type Member, VOICES, sayingOf, voiceGain, type Saying, type HeadChoice, type LineChoice, lineFor, type Focus, PARENT, type Shape, shapeOf, SHAPES, FAMILY_LINES, HEAD_NAMES, HEADS, type Kid, LINE_NAMES, ACTIVITY, bot, createKit, gainOf, TIERS, isHeard, type Heard, LIMITS, LAB, EFFECTS, MOMENTS, animate, STYLE, type Experiment, FONT, frame, ICONS, lookOf, LOOKS, MOMENT, PART, pixels, SIZE, SOUNDS, SPACE, STANDING, STATES, type IconName, type Ink, type Kit, type Mood } from "../kit";
import { DOCS, docsHtml } from "./docs";
import { GUIDE, guideHtml } from "./guide";
import { perch } from "./perch";
import { GROUPS, piecesOf, type Tried } from "./pieces";
import { DEMO, MOODS, type Demo } from "../kit/demo";

Object.assign(globalThis, { h, Fragment });
const $ = (id: string) => document.getElementById(id)!;
const html = (said: string): Node[] => { const made = document.createElement("template"); made.innerHTML = said; return [...made.content.childNodes]; };
// Only what has changed is put in again: a list that is the same stays as it is.
const written = new Map<string, string>();
const write = (id: string, said: string) => { if (written.get(id) !== said) { written.set(id, said); void swap($(id), ...html(said)); } };
const img = (source: string, alt: string) => `<img alt="${alt}" data-source="${encodeURIComponent(source)}" src="${drawnAs(source)}">`;
// The look that was picked last, or Classic. A page opened as a file may have no store.
const saved = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* it is picked for this visit */ } };
let now: Demo = { ...DEMO, look: saved("groot-look") ?? "classic", isSettingsOpen: false };
let shape: Shape = shapeOf(saved("groot-shape") ?? "classic");
let hasMotion = false;
let pageOpen = false;
// What was typed and picked in the samples of this page.
const tried: Tried = { find: "", address: "http://example.com", tab: "now", page: 1, isCallOpen: false, look: "airy" };
const attempt = (change: Partial<typeof tried>, heard = true) => { Object.assign(tried, change); draw(); if (heard) sound("hop"); };
const PLACES = ["Berlin", "Delhi", "Lagos", "Lima", "London", "Osaka", "Paris", "Quito"];
const foundPlaces = () => PLACES.filter((one) => one.toLowerCase().includes(tried.find.trim().toLowerCase()));

let last: Heard | undefined;
let isOwnVoice = saved("groot-voice") !== "tunes";
let clip: HTMLAudioElement | undefined;
// A browser cannot play above full, so everything is taken down by the same amount but for the quietest file. Who is still heard stops.
function start(source: string, gain: number) {
  clip?.pause();
  clip = new Audio(source);
  clip.volume = Math.min(1, gain / 2);
  void clip.play().catch(() => undefined);
  return clip;
}
function sound(mood: Mood, isAsked = false) {
  const { asset } = SOUNDS[mood];
  if (!asset || (!isAsked && !isHeard(last, mood, Date.now()))) return;
  last = { mood, at: Date.now() };
  if (isOwnVoice) speak({ mood }); else start(asset, gainOf(mood, now.volume));
}
function speak(what: Saying, child?: string, by: Shape = shape) {
  const said = sayingOf({ shape: by, child }, what);
  return said && start(`data:${said.mime};base64,${said.base64}`, voiceGain(what, now.volume));
}
// One small bot after the other, each at its own step.
function speakAll(by: Shape, kids: Kid[]) {
  const [kid, ...rest] = kids;
  if (!kid) return;
  const said = speak({ task: kid.task }, kid.id, by);
  if (said) said.onended = () => { if (clip === said) setTimeout(() => { if (clip === said) speakAll(by, rest); }, 160); };
}
function set(change: Partial<Demo>, heard?: Mood) {
  now = { ...now, ...change };
  if (change.look) save("groot-look", change.look);
  draw();
  if (heard && now.isOn) sound(heard, heard !== "hop");
}

// What each colour is for.
const INKS: [keyof Ink, string][] = [
  ["strong", "Names"], ["text", "What is read"], ["mute", "What is glanced at"], ["accent", "Needs the user, or due"], ["bad", "Broken"],
  ["go", "Ready, or done"], ["hold", "In review, or blocked"], ["fresh", "In progress"], ["id", "A code to look up"], ["ring", "Edges of buttons"], ["line", "Quiet lines"],
];
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
};

// The small bots: who is at work in the example, which versions are shown, and who was pressed.
const CREWS: Record<string, [string, Kid[]]> = {
  work: ["All at work", [{ id: "D-1", task: "building", said: "41 min" }, { id: "D-2", task: "searching", said: "12 min" }, { id: "D-3", task: "testing", said: "5 min" }, { id: "D-4", task: "queued", said: "2 min" }]],
  needs: ["One needs you", [{ id: "D-1", task: "building", said: "41 min" }, { id: "D-2", task: "stuck", said: "12 min" }, { id: "D-3", task: "quiet", said: "for 25 min" }]],
  none: ["Nobody", []],
  one: ["Only one", [{ id: "D-1", task: "reading", said: "1 min" }]],
};
const SAYS: Partial<Record<Kid["task"], string>> = { building: "I'm building it, 41 min so far.", searching: "I'm searching the code.", testing: "I'm testing it. Two tests are left.", queued: "I'm waiting for room on the computer.", stuck: "I need your help: which colour do you want?", quiet: "Nobody has heard from me for 25 min.", reading: "I'm reading what to do." };
let family: { crew: string; head: HeadChoice; line: LineChoice; asked?: Focus & { of: "head" | "line" } } = { crew: "work", head: "clean", line: "row" };
// The buttons stay; only the mark on the one in use moves.
function mark(id: string, buttons: string) {
  if ($(id).childElementCount === 0) $(id).innerHTML = buttons;
  const chosen = html(buttons).map((one) => (one as Element).getAttribute("aria-pressed")!);
  [...$(id).children].forEach((one, at) => one.setAttribute("aria-pressed", chosen[at]!));
}
const picks = (all: readonly (readonly [string, string])[], chosen: string, name: string) => all.map(([key, label]) => `<button data-pick="${name}" data-value="${key}" aria-pressed="${key === chosen}">${label}</button>`).join("");
const HEAD_USES = { auto: "One at a time when one needs you, with words up to three, a list from four.", clean: "The parent looks after each in turn.", words: "With what each does, and for how long.", house: "A room for each. The lamp says how it goes.", yard: "The same, outdoors.", parade: "They walk from end to end.", spotlight: "The parent and one child, by turns.", list: "A line for each. Says the most." } as const;
const LINE_USES = { auto: "By name when one is alone or needs you, the garden for a few, a count for many.", row: "They walk from end to end.", turns: "One child by turns, in words.", little: "The clean head, small.", peek: "They look over the edge.", least: "The lowest of them.", train: "The parent drives, each has a waggon.", garden: "The little family, outdoors.", names: "Each with its number." } as const;
// The room a sample has in its card, as wide as the panel at most: a drawing is made for its room, so that nothing has to be scrolled aside.
function roomOf(sample: "piece" | "family"): number {
  const all = $("pieces").clientWidth;
  // As the page's styles have it: narrower cards, with less around the sample, where there is less room.
  const [least, around] = $("pieces").closest(".page")!.clientWidth - parseFloat(getComputedStyle($("pieces").closest(".page")!).paddingLeft) * 2 <= 860 ? [350, 26] : [400, 34];
  const inCard = (width: number) => Math.max(240, Math.min(380, Math.floor(width) - around));
  if (sample === "family") return inCard(all);
  const across = Math.max(1, Math.floor((all + 20) / (Math.min(all, least) + 20)));
  return inCard((all - (across - 1) * 20) / across);
}
// The team, in one case at a time.
const ACTS: Record<Act, [string, string]> = { rest: ["At rest", ""], asked: ["Just asked", "Yes?"], work: ["At work", "Works"], stuck: ["Needs you", "Needs you"], done: ["Just finished", "Finished"] };
let act: Act = "rest";
// The play they give at the press of a button, and since when.
let given: { play: Play; at: number } | undefined;
let turn = 0;
function perform(name: PlayName) {
  const all = Object.keys(CAST) as Member[];
  // Each press gives the next of them the part.
  const who = all[(turn += 1) % all.length]!;
  const at = Date.now();
  act = "rest";
  given = { play: playFor(name, who, all, all[(turn + 2) % all.length]), at };
  setTimeout(() => { if (given?.at === at) { given = undefined; drawTeam(); } }, timesOf(given.play).ends * 1000);
  sound("hop");
  drawTeam();
}
function drawTeam() {
  // Who presses a play wants to see it, also while the page holds still.
  const kit = createKit({ Box, Button, Code, Input, Markdown, Select, Svg } as never, lookOf(now.look), roomOf("family"), { shape, isStill: !hasMotion && !given });
  const all = Object.keys(CAST) as Member[];
  const nameOf = (id: string) => id[0]!.toUpperCase() + id.slice(1);
  mark("acts", picks((Object.keys(ACTS) as Act[]).map((key) => [key, ACTS[key][0]] as const), act, "act"));
  mark("plays", picks((Object.keys(PLAYS) as PlayName[]).map((key) => [key, PLAYS[key]] as const), given?.play.name ?? "", "play"));
  void swap($("team"), kit.team("team", all.map((id) => ({ id, name: nameOf(id), said: ACTS[act][1] || "Ready", act })), "Press one to ask it.", () => { act = "asked"; sound("hop"); drawTeam(); }, given) as never);
  $("cast").innerHTML = all.map((id) => `<li><b>${nameOf(id)}</b> <span>${CAST[id].nature}. ${{ rest: `At rest it ${CAST[id].rest}`, asked: "Asked, it hops", work: `At work it ${CAST[id].work}`, stuck: "Needing you, it stands still under a question mark", done: `Just finished, it ${CAST[id].done}` }[act]}.</span></li>`).join("");
}
function drawFamily() {
  // Held still, each stands at its own place, and is pressed there.
  const kit = createKit({ Box, Button, Code, Input, Markdown, Select, Svg } as never, lookOf(now.look), roomOf("family"), { shape, isStill: !hasMotion });
  const kids = CREWS[family.crew]![1];
  const { head, asked } = family;
  const line = lineFor(kids, family.line, kit.room, asked?.of === "line" ? asked.id : "");
  const asking = (of: "head" | "line") => ({
    focus: asked?.of === of ? asked : undefined,
    onAsk: (id: string) => { family.asked = asked?.of === of && asked.id === id ? undefined : { id, at: Date.now() / 1000, of }; answerAloud(id); drawFamily(); },
  });
  const answerAloud = (id: string) => {
    const kid = kids.find((one) => one.id === id);
    if (!family.asked || !isOwnVoice) return sound("hop");
    speak({ task: kid?.task ?? (kids.some((one) => one.task === "stuck") ? "stuck" : "working") }, kid?.id);
  };
  const answer = (of: "head" | "line") => {
    if (asked?.of !== of) return null;
    const kid = kids.find((one) => one.id === asked.id);
    const said = asked.id === PARENT || !kid ? [kids.some((one) => one.task === "stuck") ? "D-2 needs your help." : "Nobody needs you now."] : [SAYS[kid.task] ?? ""];
    return kit.answer(`${of}-answer`, kids, of === "head" ? head : line, asked, kid?.id ?? `${kids.length} at work`, said, kit.button(`${of}-close`, "Close", () => { family.asked = undefined; drawFamily(); }));
  };
  const put = (id: string, ...all: unknown[]) => {
    const made = Box({ flexDirection: "column", gap: 0.5, children: all }) as Element;
    // The links that lie over a drawing are for the finger; there are far too many to step through by key.
    for (const link of made.querySelectorAll<HTMLElement>('a[data-key*="family-"]')) { link.tabIndex = -1; link.setAttribute("aria-hidden", "true"); }
    void swap($(id), made);
  };
  mark("crews", picks(Object.entries(CREWS).map(([key, [label]]) => [key, label] as const), family.crew, "crew"));
  mark("heads", picks([["auto", "Auto"], ...HEADS.map((one) => [one, HEAD_NAMES[one]] as const)], head, "head"));
  mark("lines", picks([["auto", "Auto"], ...FAMILY_LINES.map((one) => [one, LINE_NAMES[one]] as const)], family.line, "line"));
  $("head-about").textContent = HEAD_USES[head];
  $("line-about").textContent = LINE_USES[family.line];
  // With nobody at work House and Garden stay, and the others give way to the bot alone.
  const strip = { title: "Groot", mood: "happy" as const, head: "Good morning", line: "Nothing needs you", count: { n: 0, label: "for you" } };
  if (kids.length === 0) {
    // Nothing needs the user here, so Auto takes the garden.
    const home = head === "auto" ? "yard" : head === "house" || head === "yard" ? head : undefined;
    put("head", home ? kit.home(home, strip) : kit.strip(strip));
    put("line", kit.folded("line", ["Nothing needs you"], "happy", () => sound("hop")));
    $("head-code").textContent = home ? `kit.home("${home}", strip)` : "kit.strip(strip)";
    $("line-code").textContent = 'kit.folded("unfold", slides, mood, onUnfold)';
    return;
  }
  put("head", kit.family(kids, head, asking("head")), answer("head"));
  put("line", kit.foldedFamily("line", kids, line, () => sound("hop"), asking("line")), answer("line"));
  $("head-code").textContent = `kit.family(kids, "${head}", { focus, onAsk })`;
  $("line-code").textContent = `kit.foldedFamily("unfold", kids, "${line}", onUnfold, { focus, onAsk })`;
}

// The overview: Groot as it is met, in four situations. The chat says what happened, the line and the panel say it their way.
type Row = Omit<Parameters<Kit["row"]>[0], "onPress">;
type Scene = { label: string; talk: [string, string]; mood: Mood; head: string; line: string; count: number; kids?: Kid[]; focus?: Row; rest: [string, Row[]][] };
const row = (id: string, name: string, state: Row["state"], line: string, more: Partial<Row> = {}): Row => ({ key: `scene-${id}`, id, name, state, line, ...more });
const SCENES: Record<string, Scene> = {
  work: {
    label: "At work", talk: ["Build the export, and look into the slow search.", "Three agents are on it. Nothing needs you for now."],
    mood: "work", head: "3 running", line: "Nothing needs you", count: 0,
    kids: [{ id: "D-1", task: "building", said: "41 min" }, { id: "D-2", task: "searching", said: "12 min" }, { id: "D-3", task: "testing", said: "5 min" }],
    rest: [["Running", [row("D-1", "Export to a file", "running", "Writing the last part", { progress: 3 }), row("D-2", "Slow search", "running", "Looking for the cause", { progress: 1 }), row("D-3", "Dates in the list", "running", "Two tests are left", { progress: 3 })]], ["Later", [row("D-4", "Tidy the settings", "waiting", "Starts after D-1", { progress: 0 })]]],
  },
  needs: {
    label: "Needs you", talk: ["Build the export, and look into the slow search.", "The export can be a table or plain text. Which one do you want?"],
    mood: "ping", head: "1 needs you", line: "Next: D-1 Table or text?", count: 1,
    focus: row("D-1", "Export to a file", "needs", "Table or text?", { isOwn: true, corner: "today", isUrgent: true }),
    rest: [["Running", [row("D-2", "Slow search", "running", "The cause is found", { progress: 2 }), row("D-3", "Dates in the list", "running", "One test is left", { progress: 3 })]], ["Later", [row("D-4", "Tidy the settings", "waiting", "Starts after D-1", { progress: 0 })]]],
  },
  broken: {
    label: "A check failed", talk: ["Make it a table.", "The table is in. One check failed: the file has no header row."],
    mood: "alarm", head: "1 check failed", line: "Next: D-1 Fix the failed check", count: 1,
    focus: row("D-1", "Export to a file", "broken", "Fix the failed check", { isOwn: true, corner: "today", isUrgent: true }),
    rest: [["Running", [row("D-2", "Slow search", "running", "Testing the fix", { progress: 3 })]], ["Later", [row("D-4", "Tidy the settings", "waiting", "Starts after D-1", { progress: 0 })]]],
  },
  ready: {
    label: "Ready", talk: ["Fix the header row.", "Fixed, and all checks pass. The export is ready for you to look at."],
    mood: "done", head: "1 ready for you", line: "Next: D-1 Look at the export", count: 1,
    focus: row("D-1", "Export to a file", "ready", "All checks pass. Have a look", { isOwn: true, corner: "today" }),
    rest: [["Later", [row("D-4", "Tidy the settings", "waiting", "Can start now", { progress: 0 })]]],
  },
};
// An open row: why it is here, and how far it is. A task that runs has as many steps behind it as it has blocks.
const WHYS: Partial<Record<Row["state"], [string, number]>> = { needs: ["Your answer decides how it is built.", 1], broken: ["The file has no header row.", 2], ready: ["It is built, and all checks pass.", 3], waiting: ["It has not started yet.", 0] };
const inside = (kit: Kit, { state, progress = 0 }: Row) => {
  const [why, done] = WHYS[state] ?? ["An agent is on it.", progress - 1];
  return [kit.part("Why", why), ...["Plan it", "Build it", "Test it"].map((step, at) => kit.step(step, at < done, at === done && state === "running" ? "running" : undefined))];
};
const BEFORE: [string, string][] = [
  ["What is open in this project?", "Three tasks: the export, the slow search, and dates that are in the wrong order. The settings can wait."],
  ["Start with the dates.", "Found it: the list sorts them as text. The fix is in, and its tests are running."],
];
let scene = "work";
let openRow = "";
// The overview moves by itself, until it is paused or for who asks for less; the samples of the page hold still.
const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let isPlaying = !isCalm && saved("groot-hero") !== "paused";
let isOpen = false;
function setOpen(is: boolean) {
  isOpen = is;
  $("hero").dataset.open = String(is);
  const hidden = is ? $("closed") : $("panel");
  // Whoever pressed inside what goes away is left at the switch, not nowhere.
  const wasInside = hidden.contains(document.activeElement);
  $("closed").inert = is;
  $("panel").inert = !is;
  mark("state", picks([["collapsed", "Collapsed"], ["open", "Open"]], is ? "open" : "collapsed", "state"));
  if (wasInside) $("state").querySelector<HTMLElement>("[aria-pressed=true]")!.focus({ preventScroll: true });
}
// It is drawn at its own times, so it says for itself whether it moves.
const onPerch = perch((source, width) => {
  setMoving(isPlaying);
  void swap($("perch"), Svg({ width, alt: "", source }));
  setMoving(hasMotion);
}, isCalm);
function drawScene() {
  setMoving(isPlaying);
  drawHero();
  setMoving(hasMotion);
}
function drawHero() {
  $("hero").dataset.scene = scene;
  $("hold").textContent = isPlaying ? "Pause" : "Play";
  $("hold").dataset.icon = isPlaying ? "pause" : "play";
  const one = SCENES[scene]!;
  const kitOf = (width: number) => createKit({ Box, Button, Code, Input, Markdown, Select, Svg } as never, lookOf(now.look), width, { shape, isStill: !isPlaying });
  const kit = kitOf(Math.min(380, $("pane").clientWidth - 28));
  const hop = () => sound("hop");
  const unfold = () => { hop(); setOpen(true); };
  const shown = (what: Row, isFocus = false) => kit.row({
    ...what, isFocus, onPress: () => { openRow = openRow === what.id ? "" : what.id; hop(); drawScene(); },
    children: openRow === what.id ? inside(kit, what) : null,
  });
  mark("scenes", picks(Object.entries(SCENES).map(([key, { label }]) => [key, label] as const), scene, "scene"));
  // What was said before stays above, as in a chat; only what is new comes in.
  const said = [...BEFORE, ...(scene === "work" ? [] : Object.values(SCENES).slice(1, Object.keys(SCENES).indexOf(scene)).map((past) => past.talk)), one.talk];
  write("talk", said.map(([asked, told], at) => { const is = at === said.length - 1 ? "new" : ""; return `<p class="own ${is}">${asked}</p><p class="${is}">${told}</p>`; }).join(""));
  void swap($("pane"), kit.sheet([
    one.kids ? kit.family(one.kids, "clean") : kit.strip({ title: "Groot", mood: one.mood, head: one.head, line: one.line, count: { n: one.count, label: "for you" } }),
    one.focus ? kit.line([kit.tag("Now"), kit.refresh("scene-refresh", hop)]) : null,
    one.focus ? shown(one.focus, true) : null,
    ...one.rest.map(([title, rows]) => kit.section(title, rows.map((what) => shown(what)), { count: rows.length })),
  ]) as never);
  // As wide as its place, so that its drawings stay at their own size.
  const line = kitOf(Math.max(240, $("closed").clientWidth));
  const all = [...(one.focus ? [one.focus] : []), ...one.rest.flatMap(([, rows]) => rows)];
  void swap($("closed"), (one.kids ? line.foldedFamily("scene-line", one.kids, "row", unfold) : line.folded("scene-line", all.map((what) => ({ ...what, line: what.line ?? "" })), one.mood, unfold)) as never);
  const look = lookOf(now.look);
  const wide = $("hero").clientWidth >= 1180;
  onPerch({ scene, look, shape, isPlaying, room: document.querySelector(".window")!.clientWidth, zoom: wide ? 4 : 2 });
}

// Every component on its own. What is typed, picked and opened in them stays here.
const PIECES = piecesOf({
  get now() { return now; }, get isOpen() { return pageOpen; }, tried, found: () => foundPlaces(), of: PLACES.length, Box, sound, set, attempt,
  toggle: () => { pageOpen = !pageOpen; draw(); sound("hop"); },
});
const idOf = (name: string) => `c-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`;

$("pieces").innerHTML = GROUPS.map(([title, about, names]) => `<div id="${idOf(title)}" class="block"><h3>${title}<span class="count">${names.length}</span></h3><p>${about}</p><div class="pieces"></div></div>`).join("");
const opened = new Set<string>();

function draw() {
  setMoving(hasMotion);
  const draws: Record<string, string> = {};
  const look = lookOf(now.look);
  const { ink } = look;
  const css = document.documentElement.style;
  for (const [key, value] of Object.entries({ ...ink, back: look.back, orange: look.orange, band: look.band ?? ink.line, head: look.head })) css.setProperty(`--${key}`, value);
  const isLight = light(look.back) > 0.5;
  for (const [key, value] of Object.entries(isLight ? { text: "#3b3b3b", field: "#ffffff", edge: "#c5c5c5" } : { text: "#cccccc", field: "#262626", edge: "#4a4a4a" })) css.setProperty(`--vs-${key}`, value);
  // The ground of code: darker than a dark page, lighter than a light one.
  css.setProperty("--code", isLight ? "color-mix(in srgb,#fff 72%,var(--back))" : "color-mix(in srgb,#000 42%,var(--back))");
  css.setProperty("--i-down", asUrl(DOWN, look.icon, 1));
  void swap($("mark"), Svg({ width: 38, alt: "", source: frame(76, 50, bot(look, 5, 8, "watch", { shape, isStill: true })) }));

  for (const [id, all, chosen] of [["looks", LOOKS.map((one) => [one.key, one.label] as const), look.key], ["shapes", SHAPES, shape]] as const) {
    const box = $(id) as HTMLSelectElement;
    if (box.options.length === 0) box.append(...all.map(([key, label]) => new Option(label, key)));
    box.value = chosen;
  }
  drawScene();

  // The same few things in every style of the lab, side by side; and every effect on its own.
  void swap($("lab"), ...(Object.keys(LAB) as Experiment[]).map((key) => {
    const one = LAB[key];
    const own = createKit({ Box, Button, Code, Input, Markdown, Select, Svg } as never, look, 300, { isStill: now.isStill, shape, style: one.style });
    const card = document.createElement("article");
    card.innerHTML = `<h3>${one.label}</h3><p>${one.why}</p>`;
    const n = () => sound("hop");
    card.append(own.sheet([
      own.section("News", own.reveal(() => [
        own.row({ key: `${key}-1`, id: "C-1", name: "Came in just now", state: "waiting", line: "New on the list", progress: 1, change: "new", onPress: n }),
        own.row({ key: `${key}-2`, id: "C-2", name: "Moved on", state: "running", line: "From one block to three", progress: 3, was: 1, change: "updated", onPress: n }),
        own.row({ key: `${key}-3`, id: "C-3", name: "Something broke", state: "broken", line: "Fix the check", isOwn: true, hasAttention: true, onPress: n }),
      ]), { count: 3, news: 2, onFold: n }),
      own.section("Folded", null, { count: 4, news: 1, isFolded: true, onFold: n, summary: "D-1, D-2, D-3, D-4" }),
      own.skeleton(1),
    ]) as never);
    return card;
  }));
  draws["effects"] = MOMENTS.map((moment) => `<li><b>${moment}</b><span>${Object.entries(EFFECTS[moment]).map(([name, effect]) => {
    const motion = { ...STYLE.motion, use: { ...STYLE.motion.use, [moment]: name } };
    const block = (["change", "badge"].includes(moment) ? `<rect x="12" y="4" width="40" height="14" fill="${ink.line}"/>` : "") + animate(moment, `<rect x="12" y="4" width="40" height="14" fill="${look.orange}"/>`, motion);
    return `<i><button data-move aria-label="Play">${img(frame(64, 22, block), `${moment}: ${name}`)}</button><b>${name}</b> ${effect.ms} ms</i>`;
  }).join("")}</span></li>`).join("");
  draws["inks"] = INKS.map(([key, use]) => {
    const ratio = contrast(ink[key], look.back);
    return `<li><i style="background:${ink[key]}"></i><b>${key}</b><span>${use}</span><code>${ink[key]}</code><em>${ratio.toFixed(1)}:1</em></li>`;
  }).join("");
  draws["grounds"] = ([["back", look.back, "The sheet"], ["band", look.band, "Behind the user's own rows"], ["orange", look.orange, "The bot, what is on, the tag in some looks"], ["frame", look.frame, "The card's edge"], ["head", look.head, "Section names"]] as const)
    .map(([key, hex, use]) => `<li><i style="background:${hex ?? "none"}"></i><b>${key}</b><span>${use}</span><code>${hex ?? "none"}</code></li>`).join("");
  draws["states"] = Object.entries(STATES).map(([key, one]) => `<li><b style="color:${ink[one.ink]}">${one.mark ? img(frame(8, 10, pixels(ICONS[one.mark], 0, 1, 2, ink[one.ink])), "") + " " : ""}${one.word}</b><span>${key}, in the colour ${one.ink}</span></li>`).join("");
  draws["icons"] = (Object.keys(ICONS) as IconName[]).map((name) => {
    const art = ICONS[name];
    return `<li>${img(frame(art[0]!.length * 5, art.length * 5, pixels(art, 0, 0, 5, ink.text)), name)}<code>${name}</code></li>`;
  }).join("");

  const small = createKit({ Box, Button, Code, Input, Markdown, Select, Svg } as never, look, roomOf("piece"), { shape });
  drawFamily();
  drawTeam();
  const known = GROUPS.flatMap(([, , names]) => names);
  const missing = PIECES.filter(([name]) => !known.includes(name)).map(([name]) => name);
  if (missing.length > 0) throw new Error(`In no group of the page: ${missing.join(", ")}`);
  for (const [title, , names] of GROUPS)
    void swap($(idOf(title)).querySelector(".pieces")!, ...names.map((wanted) => {
      const [name, use, make, code] = PIECES.find(([one]) => one === wanted)!;
      const item = document.createElement("article");
      item.innerHTML = `<header><h4>${name}</h4><p>${use.replace(/`([^`]+)`/g, "<code>$1</code>")}</p></header><div class="stage"></div><details><summary data-icon="play">Show code</summary><pre></pre></details>`;
      const code_ = item.querySelector("details")!;
      code_.open = opened.has(name);
      code_.ontoggle = () => void (code_.open ? opened.add(name) : opened.delete(name));
      item.querySelector("pre")!.textContent = code;
      item.querySelector(".stage")!.append(Box({ flexDirection: "column", gap: 0.5, children: make(small) }));
      return item;
    }));
  draws["activity"] = Object.entries(ACTIVITY).map(([doing, mood]) => `<li><button data-move aria-label="Move">${img(frame(150, 76, bot(look, 43, 24, mood, { shape, isStill: now.isStill })), `The bot: ${mood}`)}</button><b class="name">${doing}</b><span>${mood}</span></li>`).join("");
  const moods = (isStanding: boolean) => MOODS.filter((mood) => (STANDING as readonly string[]).includes(mood) === isStanding).map((mood) =>
    `<li><button data-move aria-label="Move">${img(frame(150, 76, bot(look, 43, 24, mood, { shape, isStill: now.isStill })), `The bot: ${mood}`)}</button><b class="name">${mood}</b><span>${SOUNDS[mood].use}</span>${SOUNDS[mood].asset ? `<button class="do" data-icon="note" data-play="${mood}" aria-label="Hear ${mood}">Hear it</button>` : ""}</li>`).join("");
  draws["voices"] = SHAPES.map(([key, name]) => {
    const say = (what: string, label: string) => `<button class="do" data-icon="note" data-voice="${key}" data-say="${what}" aria-label="${name}: ${label}">${label}</button>`;
    return `<li><button data-move aria-label="Move">${img(frame(150, 76, bot(look, 43, 24, "work", { shape: key, isStill: now.isStill })), `The bot: ${name}`)}</button><b class="name">${name}</b><span>${VOICES[key].use}</span><div class="says">${say("hello", "Hello")}${say("ping", "Needs you")}${say("done", "Done")}${say("children", "Its children")}</div></li>`;
  }).join("");
  draws["moods"] = moods(false);
  draws["standing"] = moods(true);
  for (const [id, said] of Object.entries(draws)) write(id, said);
}

// The page's own buttons have the kit's icons: as masks, so that they take the colour of the words.
// The arrow is that of `kit.arrow`: three bars, each shorter than the last.
const ARROW = Array.from({ length: 11 }, (_, y) => [11, 7, 3].map((long) => (Math.abs(y - 5) <= (long - 1) / 2 ? "###" : "...")).join(""));
const DOWN = Array.from({ length: 9 }, (_, y) => { const long = [10, 6, 2][Math.floor(y / 3)]!; return ".".repeat((10 - long) / 2) + "#".repeat(long) + ".".repeat((10 - long) / 2); });
const asUrl = (art: string[], ink: string, px = 2) => `url("data:image/svg+xml,${encodeURIComponent(frame(art[0]!.length * px, art.length * px, pixels(art, 0, 0, px, ink)))}")`;
document.documentElement.style.setProperty("--i-play", asUrl(ARROW, "#000", 1));
for (const name of ["pause", "note"] as const) document.documentElement.style.setProperty(`--i-${name}`, asUrl(ICONS[name], "#000"));

$("sizes").innerHTML = ([["head", SIZE.head, "600", "The strip's headline"], ["title", SIZE.title, "600", "Names, the card's title"], ["small", SIZE.small, "400", "Everything else"], ["small, bold", SIZE.small, "600", "Section names, labels"], ["figure", SIZE.figure, "600", "The one number of the strip"], ["link", SIZE.link, "400", "Codes; VS Code sets this one"]] as const)
  .map(([name, size, weight, use]) => `<li><span style="font-size:${size}px;font-weight:${weight}">Fix the failed check 0123</span><code>${name} ${size}px / ${weight}</code><small>${use}</small></li>`).join("");
$("font").textContent = FONT;
const list = (all: [string, string | number, string][]) => all.map(([name, value, use]) => `<tr><td>${name}</td><td><code>${value}</code></td><td>${use}</td></tr>`).join("");
$("space").innerHTML = list([
  ["setting", SPACE.setting, "A setting and its buttons"], ["part", SPACE.part, "Parts of an open row"], ["button", SPACE.button, "Buttons side by side"], ["list", SPACE.list, "Rows of a section"],
  ["inline", SPACE.inline, "Sections above the message box"], ["section", SPACE.section, "Sections in the panel"],
]);
$("parts").innerHTML = list([
  ["control", `${PART.control}px`, "Height of a button"], ["press", `${PART.press}px`, "Height in which an arrow, refresh and a switch are pressed"], ["button", `${PART.button}px`, "Narrowest button"], ["icon", `${PART.icon}px`, "Width of a pressed icon"],
  ["switch", `${PART.switchWide} x ${PART.switchTall}px`, "Its knob is 10px"], ["gutter", `${PART.gutter}px`, "Column of marks before a row"], ["indent", `${PART.indent}px`, "Room for the bent line"], ["cardSplit", `${PART.cardSplit}px`, "The card has two halves from here"],
]);
const many = (count: number) => count.toLocaleString("en");
$("limits").innerHTML = list([
  ["pictures", many(LIMITS.pictures), "In one pane. A row takes about three, so this one comes first"], ["characters", many(LIMITS.characters), "In one pane, drawings included"],
  ["elements", many(LIMITS.elements), "In one pane"], ["depth", many(LIMITS.depth), "Boxes in Boxes"], ["side", `${many(LIMITS.side)}px`, "Longest side of a drawing"],
  ["redraws", many(LIMITS.redraws), "A second: motion is CSS in a drawing"], ["inline", `${LIMITS.inlineRows} lines`, "Above the message box, before it scrolls"],
]);
$("tiers").innerHTML = list(Object.entries(TIERS).map(([name, one]) => [name, `x ${one.gain}`, one.use]));
$("moments").innerHTML = list([["press", `${MOMENT.press} ms`, "After a press"], ["step", `${MOMENT.step} ms`, "A try-out, one step of a tour"], ["news", `${MOMENT.news} ms`, "After news"]]);

const VOICED_KIDS: Kid[] = [{ id: "D-1", task: "building", said: "" }, { id: "D-2", task: "searching", said: "" }, { id: "D-3", task: "testing", said: "" }, { id: "D-4", task: "stuck", said: "" }];
const drawVoice = () => mark("voice", picks([["own", "Own voice"], ["tunes", "Tunes"]], isOwnVoice ? "own" : "tunes", "voice"));
drawVoice();
document.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-pick],button[data-play],button[data-voice],button[data-replay],button[data-move]");
  if (!button) return;
  const { pick, value } = button.dataset;
  if (button.dataset.voice) {
    const by = button.dataset.voice as Shape;
    return button.dataset.say === "children" ? speakAll(by, VOICED_KIDS) : void speak({ mood: button.dataset.say as Mood }, undefined, by);
  }
  if (pick === "voice") { isOwnVoice = value === "own"; save("groot-voice", value!); drawVoice(); return sound("hello", true); }
  if (button.dataset.play) return sound(button.dataset.play as Mood, true);
  if (button.hasAttribute("data-move")) return void play(button);
  if (button.hasAttribute("data-replay")) return void play($("lab"));
  if (pick === "state") { sound("hop"); return setOpen(value === "open"); }
  if (pick === "scene") { scene = value!; openRow = ""; return drawScene(); }
  if (pick === "play") return perform(value as PlayName);
  if (pick === "act") { act = value as Act; given = undefined; sound("hop"); return drawTeam(); }
  if (pick === "crew") family = { ...family, crew: value!, asked: undefined };
  if (pick === "head") family = { ...family, head: value as HeadChoice, asked: undefined };
  if (pick === "line") family = { ...family, line: value as LineChoice, asked: undefined };
  drawFamily();
});
$("looks").onchange = (event) => set({ look: (event.target as HTMLSelectElement).value });
$("shapes").onchange = (event) => { shape = shapeOf((event.target as HTMLSelectElement).value); save("groot-shape", shape); draw(); };
$("motion-on").onchange = (event) => { hasMotion = (event.target as HTMLInputElement).checked; draw(); };
draw();

// The guide, and its code to copy. A page opened as a file may not reach the clipboard: then the code is marked, ready for the keys.
$("docs").innerHTML = docsHtml();
$("guide").innerHTML = guideHtml();
for (const button of $("guide").querySelectorAll<HTMLButtonElement>("[data-copy]"))
  button.onclick = async () => {
    const source = button.closest(".sample")!.querySelector("pre")!;
    const isCopied = await navigator.clipboard.writeText(source.textContent!).then(() => true, () => false);
    if (!isCopied) getSelection()!.selectAllChildren(source);
    button.textContent = isCopied ? "Copied" : "Marked";
    setTimeout(() => { button.textContent = "Copy"; }, 1600);
  };

// The menu, and where the reader is in it.
const MENU: [string, [string, string][]][] = [
  ["", [["Overview", "overview"]]],
  ["Basics", [["Colour", "colour"], ["Type and icons", "type"], ["Space and size", "space-size"]]],
  ["Components", ["Small bots", ...GROUPS.map(([title]) => title)].map((title) => [title, idOf(title)] as [string, string])],
  ["Character", [["The bot", "bot"], ["Sound", "sound"], ["Motion", "motion"]]],
  ["Documentation", DOCS],
  ["Plugins in short", GUIDE.map(([name, id]) => [name, id] as [string, string])],
  ["Reference", [["VS Code limits", "vscode"]]],
];
$("menu").insertAdjacentHTML("beforeend", MENU.map(([title, rows], n) => {
  const inside = rows.map(([label, id]) => `<a href="#${id}">${label}</a>`).join("");
  if (!title) return `<div class="group">${inside}</div>`;
  return `<div class="group"><button class="fold" data-icon="play" aria-expanded="false" aria-controls="rows-${n}">${title}<span class="count">${rows.length}</span></button><div class="rows" id="rows-${n}" role="group" aria-label="${title}">${inside}</div></div>`;
}).join(""));
const links = [...$("menu").querySelectorAll("a")];
const places = links.map((link) => $(link.hash.slice(1)));
// The group that the reader is in is open. Another is open once it was opened by hand, and that is kept for the next visit.
const folds = [...$("menu").querySelectorAll<HTMLElement>(".fold")];
const nameOf = (fold: HTMLElement) => fold.firstChild!.textContent!;
const kept = new Set((saved("groot-menu-open") ?? "").split("|").filter(Boolean));
const openFold = (fold: HTMLElement, is: boolean) => fold.setAttribute("aria-expanded", String(is));
for (const fold of folds) fold.onclick = () => {
  const is = fold.getAttribute("aria-expanded") !== "true";
  openFold(fold, is);
  if (is) kept.add(nameOf(fold)); else kept.delete(nameOf(fold));
  save("groot-menu-open", [...kept].join("|"));
  if (is) show(fold.nextElementSibling!.lastElementChild as HTMLElement);
};
// Scrolls the menu alone, and only as far as it must, so that the row stands clear of its edges.
function show(row: HTMLElement) {
  const menu = $("menu"), edge = menu.getBoundingClientRect(), place = row.getBoundingClientRect();
  const above = place.top - edge.top - 100, below = place.bottom - edge.bottom + 48;
  if (below > 0) menu.scrollTop += below; else if (above < 0) menu.scrollTop += above;
}
let at = -1, inGroup: Element | null = null;
function spy() {
  // The last place whose top has passed the upper third; at the end of the page, the last one.
  const isEnd = innerHeight + scrollY >= document.body.scrollHeight - 2;
  const here = isEnd ? links.length - 1 : Math.max(0, places.findLastIndex((one) => one.getBoundingClientRect().top < innerHeight / 3));
  if (here === at) return;
  at = here;
  links.forEach((link, n) => link.setAttribute("aria-current", String(n === here)));
  const group = links[here]!.closest(".group");
  if (group !== inGroup) {
    inGroup = group;
    for (const fold of folds) openFold(fold, fold.parentElement === group || kept.has(nameOf(fold)));
  }
  // On a small screen the menu is one line, and goes along.
  const { scrollWidth, clientWidth } = $("menu");
  if (scrollWidth > clientWidth) $("menu").scrollTo({ left: links[here]!.offsetLeft - 40 });
  else show(links[here]!.offsetParent ? links[here]! : group!.querySelector<HTMLElement>(".fold")!);
}
addEventListener("scroll", spy, { passive: true });
addEventListener("resize", spy);
const widths = () => [$("closed").clientWidth, $("pane").clientWidth, roomOf("piece"), roomOf("family")].join();
let wide = widths();
const fit = () => { if (widths() !== wide) { wide = widths(); draw(); } };
let fitting = 0;
addEventListener("resize", () => { clearTimeout(fitting); fitting = setTimeout(() => { fit(); drawScene(); }, 120) as never; });

// The menu can be put away; it stays so on the next visit.
function showMenu(is: boolean) {
  document.documentElement.toggleAttribute("data-menu-hidden", !is);
  $("fold-menu").setAttribute("aria-expanded", String(is));
  $("fold-menu").title = is ? "Hide menu" : "Show menu";
  $("fold-menu").setAttribute("aria-label", $("fold-menu").title);
  // A block alone has no words: they show when it is pointed at.
  for (const link of links) link.title = is ? "" : link.textContent!;
  fit();
}
$("fold-menu").onclick = () => { const is = document.documentElement.hasAttribute("data-menu-hidden"); save("groot-menu", is ? "shown" : "hidden"); showMenu(is); };
showMenu(saved("groot-menu") !== "hidden");

// The overview tells its story once: all at work, then a question comes in, then the panel opens. A press ends it.
$("shut").onclick = () => { sound("hop"); setOpen(false); };
$("hold").onclick = () => { isPlaying = !isPlaying; save("groot-hero", isPlaying ? "playing" : "paused"); drawScene(); };
if (isPlaying && scrollY < 50 && location.hash.length < 2) {
  setOpen(false);
  const story = [setTimeout(() => { scene = "needs"; drawScene(); }, 2600), setTimeout(() => setOpen(true), 4600)];
  for (const kind of ["pointerdown", "keydown"]) $("hero").addEventListener(kind, () => story.forEach(clearTimeout), { once: true });
} else { scene = "needs"; drawScene(); setOpen(true); }
spy();
