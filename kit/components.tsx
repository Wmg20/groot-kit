import { type Drawn, FAMILY_LINES, familyAt, familyHead, homeAlone, familyLine, type FamilyLine, familyPlace, type Focus, type Head, headFor, type HeadChoice, type Kid } from "./family";
import type { Elements, RenderChildren, RenderSurface } from "claude-code";
import { bot, type Shape } from "./bot";
import { bend, clip, esc, frame as framed, ICONS, lines, measure, pixels, prompt, ring, stage, text, wrap, type IconName } from "./draw";
import type { Ink, Look } from "./looks";
import { moving, roaming, strolled, turning, walking, WALKS, type Mood } from "./motion";
import { animate, DENSITY, styleOf, type StyleChoice, type View } from "./style";
import type { Play } from "./plays";
import { type Mate, mateAt, placeOf, workshop } from "./team";
import { chartOf, type ChartProps, pairsOf, type Pair, type Stat, statsOf, tableOf, type TableProps } from "./data";
import { BOLD, columns, PART, rows, SIZE, SPACE, UNIT } from "./tokens";

// Components. `createKit($.ui.resolve(e), look, width)` answers functions that draw; call them, they are no JSX tags. A `key` names
// what can be pressed and must be the pane's only one of that name.

// What a row says of itself: a word, its colour, and for what asks for a decision a shape, so that no one has to tell colours apart.
export type State = "needs" | "broken" | "ready" | "running" | "held" | "waiting";
export type Said = { word: string; ink: keyof Ink; mark?: IconName };
export const STATES: Record<State, Said> = {
  needs: { word: "Needs you", ink: "accent" },
  broken: { word: "Needs fixing", ink: "bad", mark: "stop" },
  ready: { word: "Ready", ink: "go", mark: "play" },
  running: { word: "Running", ink: "fresh" },
  held: { word: "Blocked", ink: "hold", mark: "pause" },
  waiting: { word: "Waiting", ink: "mute" },
};

// What a notice is about. `word` is for who hears it; the shape and the colour say it to who sees it.
export const TONES = {
  failed: { word: "Failed", ink: "bad", mark: "alert" },
  warning: { word: "Warning", ink: "hold", mark: "warn" },
  info: { word: "Note", ink: "fresh", mark: "info" },
  done: { word: "Done", ink: "go", mark: "tick" },
} as const satisfies Record<string, Said>;
export type Tone = keyof typeof TONES;
// The bot's pose where a list has nothing to show.
export const BLANKS = { empty: "sleep", loading: "work", failed: "alarm", done: "happy" } as const satisfies Record<string, Mood>;
export type Blank = keyof typeof BLANKS;

type Action = { label: string; onPress: Press };
export type NoticeProps = {
  key: string;
  tone: Tone;
  // What happened, then why where it is known, then what the user can do. See WRITING.md.
  problem: string;
  cause?: string;
  fix?: string;
  action?: Action;
  // Without it the notice stays until what it is about is over.
  onDismiss?: Press;
};
export type BlankProps = {
  key: string;
  kind: Blank;
  title: string;
  hint?: string;
  action?: Action;
  // The bot says it. Leave it out where the pane already shows the bot.
  hasBot?: boolean;
};

// What happened to a thing since the user last looked. The word stands first under its name.
export const CHANGES = {
  new: { word: "New", ink: "fresh", mark: "spark" },
  updated: { word: "Updated", ink: "fresh", mark: "spark" },
  comment: { word: "Comment", ink: "id", mark: "spark" },
  moved: { word: "Moved", ink: "fresh", mark: "spark" },
} as const satisfies Record<string, Said>;
export type Change = keyof typeof CHANGES;
// One thing that happened, for the timeline.
export type Happening = { at: string; said: string; ink?: keyof Ink; mark?: IconName; isNew?: boolean };
export type Feedback = "done" | "failed";

type Press = (press: { surface: RenderSurface }) => unknown;
export type RowProps = {
  key: string;
  // The code at the front, which is what opens the row: an id, or a short word.
  id: string;
  name: string;
  state: State;
  // Under the name: what is next, in a few words. Without it the row is one line.
  line?: string;
  // The user's own, drawn with the prompt's sign and on the band; any other row shows how far it is, 0 to 4.
  isOwn?: boolean;
  progress?: number;
  // The colour of the blocks, where it is not the state's.
  progressInk?: keyof Ink;
  // What is said first under the name, where it is not the state's own word; an empty list says nothing.
  says?: readonly Said[];
  // What changed, until the user has seen it; `was` is how far it had been, so that the blocks that filled up show it.
  change?: Change;
  was?: number;
  // Broken, blocked or late: its mark asks for a look, a few times.
  hasAttention?: boolean;
  // How much it shows, where that is not the kit's own view.
  view?: View;
  // In focus: where things stand, in grey under the line.
  facts?: string;
  // For later: its name is quieter.
  isQuiet?: boolean;
  // What a reader hears for the line under the name, where it is more than the line.
  alt?: string;
  // At the right edge, such as a due date; `isUrgent` puts it in the accent.
  corner?: string;
  // A second one, under the first.
  below?: string;
  isUrgent?: boolean;
  // Bold and in full: one row in a pane, at most.
  isFocus?: boolean;
  onPress: () => unknown;
  // What stands under the row: its button, or its parts while it is open.
  children?: RenderChildren;
};
// One thing on the folded line: a row in short.
export type Slide = Pick<RowProps, "state" | "isOwn" | "progress" | "progressInk" | "corner" | "isUrgent" | "name"> & { id?: string; line: string };
export type CardProps = {
  title: string;
  note?: string;
  greeting: string;
  mood: Mood;
  caption: string;
  // Two short facts: what is next, and how things stand; a figure after a colon stands out. `isHot` puts the first heading in the accent.
  next: { label: string; said: string; isHot?: boolean };
  stand: { label: string; lines: string[] };
};

// The card at half its height: what goes on, what comes next, and the one number that counts.
export type StripProps = { title: string; note?: string; mood: Mood; head: string; line: string; isHot?: boolean; count?: { n: number; label: string } };
// How the day stands, as so many tasks each.
export type Track = { done: number; running: number; broken: number; needs: number; waiting: number };

// The elements the kit draws with: every surface but the terminal, which has no Svg.
export type KitElements = Pick<Elements["vscode"], "Box" | "Button" | "Code" | "Input" | "Markdown" | "Select" | "Svg">;

// A field for words. `onSubmit` hears Enter, `onInput` every change. `error` takes the place of `hint` until it is put right.
export type FieldProps = {
  key: string;
  label: string;
  value?: string;
  placeholder?: string;
  // From 2 it takes several lines; then Shift and Enter begins a new one.
  rows?: number;
  hint?: string;
  error?: string;
  // The word of a button beside it that does what Enter does.
  submitLabel?: string;
  onSubmit: (value: string) => unknown;
  onInput?: (value: string) => unknown;
};
// A request to a service, or a tool that was called.
export const CALLS = {
  waiting: { word: "Waiting", ink: "mute" },
  running: { word: "Running", ink: "fresh" },
  ok: { word: "Worked", ink: "go", mark: "tick" },
  failed: { word: "Failed", ink: "bad", mark: "stop" },
} as const satisfies Record<string, Said>;
export type CallProps = {
  key: string;
  // GET, POST, or a short word such as Tool.
  method: string;
  name: string;
  state: keyof typeof CALLS;
  // What came back, in short: "200", "No answer in 10 s".
  status?: string;
  ms?: number;
  onPress: () => unknown;
  // What stands under it while it is open.
  children?: RenderChildren;
};
// 840 ms, 2.4 s, 3 min.
export const tookOf = (ms: number): string => (ms < 1000 ? `${Math.round(ms)} ms` : ms < 59_950 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 60_000)} min`);

export function createKit(
  { Box, Button, Code, Input, Markdown, Select, Svg }: KitElements,
  look: Look,
  width: number,
  // `href`: where a link leads on a surface that opens it; a press is answered here instead. `isStill`: the bot holds its pose, and the
  // folded line stays on its first slide. `isResting`: the bot alone holds its pose, for now; the line goes on.
  // `hasFlag`: the bot of the card, the strip and the folded line has its flag up, for what was done since the user looked.
  // `shape`: which version of the bot, see SHAPES.
    // `style`: how much it shows and how it moves, see style.ts.
  { href = "https://example.com/", isStill = false, isResting = false, hasFlag = false, shape = "prompt", style: asked }: { href?: string; isStill?: boolean; isResting?: boolean; hasFlag?: boolean; shape?: Shape; style?: StyleChoice } = {},
) {
  const style = styleOf(asked);
  const { motion } = style;
  const space = (cells: number) => cells * DENSITY[style.density];
  // While something is drawn by `reveal`, every drawing in it gets the effect of what opens, each a little after the last.
  let opening: number | undefined;
  const frame = (wide: number, tall: number, body: string) => framed(wide, tall, opening === undefined ? body : animate("open", body, motion, opening++));
  const { ink } = look;
  const room = width - 38;
  const across = columns(width);
  const linkWidth = (said: string) => said.length * SIZE.link * 0.602 + 22;

  // How much of a link's height can be seen before the line under it shows: it stands 16 px down a link of 18, and the middle is seen.
  const LINK_SEEN = 12;

  // Everything is square. VS Code rounds a coloured Box, so a block shows the middle of a larger one, its corners cut off.
  const block = (key: string, wide: number, tall: number, fill: string, inside?: RenderChildren) => (
    <Box key={`block-${key}`} flexWrap="nowrap" justifyContent="center" alignItems="center" overflow="hidden" flexShrink={0} width={columns(wide)} height={rows(tall)}>
      <Box flexWrap="nowrap" justifyContent="center" alignItems="center" flexShrink={0} width={columns(wide + 12)} height={rows(tall + 12)} backgroundColor={fill}>
        {inside}
      </Box>
    </Box>
  );
  // A block that can be pressed: it holds a link of blanks. A Button's hover would paint its colour over with grey.
  // VS Code underlines a link under the mouse and after a press, blanks too. Only the middle of a link is let through, above that line, so
  // a tall block holds several links, one over the other; the first has the block's own key. Keys are short: a pane has room for only so
  // many letters.
  const cell = (key: string, wide: number, tall: number, fill: string, onPress: () => unknown) => {
    const count = Math.ceil(tall / LINK_SEEN - 0.01);
    const text = `[${"\u00a0".repeat(Math.ceil(wide / 3) + 1)}](${href})`;
    const press = (name: string) => <Markdown key={name} text={text} onLinkPress={async () => void (await onPress())} />;
    return block(
      key,
      wide,
      tall,
      fill,
      count === 1 ? (
        <Box flexShrink={0}>{press(key)}</Box>
      ) : (
        <Box flexDirection="column" flexShrink={0}>
          {Array.from({ length: count }, (_, at) => (
            <Box key={`${at}`} flexDirection="column" justifyContent="center" overflow="hidden" flexShrink={0} height={rows(tall / count)}>
              <Box flexShrink={0}>{press(at === 0 ? key : `${key}-${at}~`)}</Box>
            </Box>
          ))}
        </Box>
      ),
    );
  };
  const line = (children: RenderChildren, key?: string) => (
    <Box {...(key ? { key } : {})} flexDirection="row" flexWrap="nowrap" justifyContent="space-between" alignItems="center" flexShrink={0} width={across}>
      {children}
    </Box>
  );

  // Words in the kit's font, on as many lines as they need. `isMute` for what is only glanced at.
  const words = (said: string, options: { x?: number; wide?: number; isMute?: boolean } = {}) => {
    const { x = 0, wide = room, isMute = false } = options;
    const drawn = lines(said, x, 2, wide, SIZE.small, isMute ? ink.mute : ink.text);
    return <Svg width={wide} source={frame(wide, Math.max(18, drawn.y + 1), drawn.svg)} alt={said} />;
  };

  // A button. It grows with its label; `isChosen` marks the one in use among several.
  const button = (key: string, label: string, onPress: Press, options: { isChosen?: boolean; wide?: number; feedback?: Feedback } = {}) => {
    const { feedback } = options;
    const wide = options.wide ?? Math.max(PART.button, 14 + 7 * label.length);
    const pad = "\u00a0".repeat((label.length < 3 ? 3 : 2) + Math.max(0, Math.ceil((wide - PART.button) / 6)));
    const drawn = block(
      `${key}-edge`,
      wide,
      PART.control,
      feedback ? ink[feedback === "done" ? "go" : "bad"] : options.isChosen ? look.orange : ink.ring,
      block(
        `${key}-face`,
        wide - 2,
        PART.control - 2,
        look.back,
        <Box flexShrink={0}>
          <Button key={key} dimColor onPress={(press) => void onPress(press)}>{`${pad}${label}${pad}`}</Button>
        </Box>,
      ),
    );
    if (!feedback) return drawn;
    // How the press went, beside it: a tick or an exclamation mark, and the word for who hears it.
    const art = ICONS[feedback === "done" ? "tick" : "stop"];
    return (
      <Box key={`${key}-told`} flexDirection="row" flexWrap="nowrap" alignItems="center" gap={SPACE.button} flexShrink={0}>
        {drawn}
        <Svg width={12} source={framed(12, 12, animate("status", pixels(art, 1, 2, 2, ink[feedback === "done" ? "go" : "bad"]), motion))} alt={feedback === "done" ? "Done" : "Failed"} />
      </Box>
    );
  };

  // On or off, told apart by shape as well as by place and colour: on is solid with its knob cut out, off is an empty track with an
  // edge. The knob, all of the track inside the edge, and a strip above and below it are pressed.
  const toggle = (key: string, isOn: boolean, onPress: () => unknown) => {
    const [edge, track, dot] = isOn ? [look.orange, look.orange, look.back] : [ink.mute, look.back, ink.mute];
    const wide = PART.switchWide - 2;
    const tall = PART.switchTall - 2;
    const pad = (tall - PART.knob) / 2;
    const knob = cell(key, PART.knob, PART.knob, dot, onPress);
    const near = cell(`${key}-near`, pad, tall, track, onPress);
    const rest = cell(`${key}-rail`, wide - PART.knob - pad, tall, track, onPress);
    // Without a ground of its own there are no corners to cut, so a strip is one Box: a pane has room for only so many letters.
    const strip = (name: string) => (
      <Box key={name} overflow="hidden" flexShrink={0} width={columns(PART.switchWide)} height={rows((PART.press - PART.switchTall) / 2)}>
        <Markdown key={name} text={`[${"\u00a0".repeat(12)}](${href})`} onLinkPress={async () => void (await onPress())} />
      </Box>
    );
    return (
      <Box key={`${key}-room`} flexDirection="column" flexShrink={0}>
        {strip(`${key}-above`)}
        {block(`${key}-edge`, PART.switchWide, PART.switchTall, edge, block(`${key}-track`, wide, tall, track, isOn ? [rest, knob, near] : [near, knob, rest]))}
        {strip(`${key}-under`)}
      </Box>
    );
  };

  // The arrow of what opens: right while closed, down while open.
  const arrow = (key: string, isOpen: boolean, onPress: () => unknown) => {
    const press = (name: string, wide: number, tall: number, fill: string) => cell(name, wide, tall, fill, onPress);
    const [wide, tall] = isOpen ? [10, 9] : [9, 11];
    return block(
      `${key}-face`,
      PART.icon,
      PART.press,
      look.back,
      <Box flexDirection="row" flexWrap="nowrap" alignItems="center" flexShrink={0}>
        {press(`${key}-left`, PART.icon - wide, PART.press, look.back)}
        <Box flexDirection="column" alignItems="center" flexShrink={0}>
          {press(`${key}-top`, wide, (PART.press - tall) / 2, look.back)}
          <Box flexDirection={isOpen ? "column" : "row"} flexWrap="nowrap" alignItems="center" flexShrink={0}>
            {(isOpen ? [10, 6, 2] : [11, 7, 3]).map((long, at) =>
              press(at === 0 ? key : `${key}-${at}`, isOpen ? long : 3, isOpen ? 3 : long, look.icon),
            )}
          </Box>
          {press(`${key}-bottom`, wide, (PART.press - tall) / 2, look.back)}
        </Box>
      </Box>,
    );
  };

  // Work goes on: four blocks, one after the other round the square. It stands in the place of a pressed icon.
  const spinner = (alt = "Working") => (
    <Svg
      width={PART.icon}
      source={framed(PART.icon, PART.press, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y], at) => animate("load", `<rect x="${11 + x! * 6}" y="${7 + y! * 6}" width="5" height="5" fill="${look.icon}"/>`, motion, at * 1.5)).join(""))}
      alt={alt}
    />
  );

  // The refresh icon: an open ring that ends in an arrow, each run of its pixels a block of its own.
  const LOOP: [number, string][] = [[2, "..###.#"], [2, ".#...##"], [2, "#...###"], [2, "#......"], [2, "#.....#"], [2, ".#...#."], [2, "..###.."]];
  const refresh = (key: string, onPress: () => unknown, isBusy = false) =>
    isBusy ? spinner() : block(
      `${key}-face`,
      PART.icon,
      PART.press,
      look.back,
      <Box flexDirection="row" flexWrap="nowrap" alignItems="center" flexShrink={0}>
        {cell(`${key}-left`, 10, PART.press, look.back, onPress)}
        <Box flexDirection="column" flexShrink={0}>
          {cell(`${key}-top`, 14, 5, look.back, onPress)}
          {LOOP.map(([tall, row], y) => (
            <Box key={`${key}-row-${y}`} flexDirection="row" flexWrap="nowrap" flexShrink={0}>
              {[...row.matchAll(/#+|\.+/g)].map((run) =>
                cell(y === 2 && run.index === 0 ? key : `${key}-${y}-${run.index}`, run[0].length * 2, tall, run[0].startsWith("#") ? look.icon : look.back, onPress),
              )}
            </Box>
          ))}
          {cell(`${key}-bottom`, 14, 5, look.back, onPress)}
        </Box>
      </Box>,
    );

  // An icon by its name, for show only.
  const icon = (name: IconName, color: keyof Ink = "text", px = 2) => {
    const art = ICONS[name];
    const wide = art[0]!.length * px;
    return <Svg width={wide} source={frame(wide, art.length * px, pixels(art, 0, 0, px, ink[color]))} alt={name} />;
  };

  // The line above a section, in the looks that have one.
  const hair = () =>
    look.hair ? <Svg width={width} source={frame(width, 1, `<rect width="${width}" height="1" fill="${look.hair}"/>`)} alt="" /> : null;

  // The name of what comes first in a pane: solid, outlined or plain, as the look has it.
  const tag = (label: string, wide = room) => {
    const long = Math.ceil(measure(label, SIZE.small)) + 14;
    const box = {
      plain: "",
      solid: `<rect width="${long}" height="18" fill="${look.tagInk}" shape-rendering="crispEdges"/>`,
      outline: `<rect x="0.5" y="0.5" width="${long - 1}" height="17" fill="none" stroke="${look.tagInk}"/>`,
    }[look.tag];
    const said = text(look.tag === "plain" ? 0 : 7, 13, label, SIZE.small, look.tag === "solid" ? look.back : look.tagInk, BOLD);
    return <Svg width={wide} source={frame(wide, 18, box + said)} alt={label} />;
  };

  // A section's name, and its count or another short fact, such as a version.
  const heading = (label: string, count?: number | string, wide = room, shown = label, news = 0) => {
    const at = measure(shown, SIZE.small) + 8 + (count === undefined ? 0 : measure(String(count), SIZE.small) + 8);
    return (
      <Svg
        width={wide}
        source={frame(wide, 16, text(0, 12, shown, SIZE.small, look.head, BOLD) + text(measure(shown, SIZE.small) + 8, 12, String(count ?? ""), SIZE.small, ink.mute) + (news > 0 ? badgeAt(at, news) : ""))}
        alt={[label, count, news > 0 ? `${news} new` : ""].filter((one) => one !== undefined && one !== "").join(", ")}
      />
    );
  };
  // How many are new: a figure with its word on the bot's colour. It hops a few times when the number changes.
  const badgeAt = (x: number, news: number) => {
    const said = `${news} new`;
    return animate("badge", `<rect x="${x}" y="3" width="${Math.ceil(measure(said, SIZE.small)) + 8}" height="13" fill="${look.orange}" shape-rendering="crispEdges"/>` + text(x + 4, 13, said, SIZE.small, look.back, BOLD), motion);
  };

  // A section: its line, its name and count, what can be pressed at its right, and what it holds. Draw none for an empty list.
  // With `onFold` it has an arrow; `isFolded` leaves its name, how many are new, and `summary`, what is worth knowing all the same.
  const section = (
    label: string,
    children: RenderChildren,
    options: { count?: number | string; shown?: string; action?: RenderChildren; news?: number; isFolded?: boolean; onFold?: () => unknown; summary?: string } = {},
  ) => (
    <Box key={`section-${label}`} flexDirection="column" gap={space(options.isFolded ? SPACE.setting : gapOf())}>
      {hair()}
      {line([heading(label, options.count, room, options.shown, options.news), options.action ?? (options.onFold ? arrow(`fold-${label}`, !options.isFolded, options.onFold) : null)])}
      {options.isFolded ? (options.summary ? <Svg width={room} source={frame(room, 18, text(0, 12, clip(options.summary, room, SIZE.small), SIZE.small, ink.mute))} alt={options.summary} /> : null) : children}
    </Box>
  );
  // Rows stand closer when they say less.
  const gapOf = (view: View = style.view) => ({ expanded: SPACE.list, compact: SPACE.part, minimal: 0.15 })[view];
  // Rows with no heading over them.
  const list = (key: string, children: RenderChildren) => (
    <Box key={key} flexDirection="column" gap={space(gapOf())}>
      {children}
    </Box>
  );
  // Draws what has just opened: each part slides into place a little after the one before. Boxes themselves cannot grow slowly.
  const reveal = (draw: () => RenderChildren): RenderChildren => {
    const before = opening;
    opening ??= 0;
    try {
      return draw();
    } finally {
      opening = before;
    }
  };

  // The mark before a thing: the user's own has the prompt's sign, any other its four blocks.
  const markOf = (one: Pick<RowProps, "state" | "isOwn" | "progress" | "progressInk" | "was" | "hasAttention">) => {
    const { progress = 0, was = progress, hasAttention = false } = one;
    const care = (mark: string) => (hasAttention ? animate("attention", mark, motion) : mark);
    if (one.isOwn) return care(prompt(one.state === "broken" ? ink.bad : ink.accent));
    const color = ink[progress === 4 ? "go" : (one.progressInk ?? STATES[one.state].ink)];
    if (was >= progress) return care(stage(look, progress, color));
    const isNew = (at: number) => at >= was && at < progress;
    const blocks = [0, 1, 2, 3];
    return stage(look, progress, color, blocks.filter((at) => !isNew(at))) + animate("status", stage(look, progress, color, blocks.filter(isNew)), motion);
  };

  // One thing on a list. Its code is a link that opens it.
  const row = (props: RowProps) => {
    const { isOwn = false, change, view = style.view } = props;
    const isMinimal = view === "minimal";
    const isFocus = props.isFocus === true && !isMinimal;
    const state = STATES[props.state];
    const told = change ? CHANGES[change] : undefined;
    // On one line there is room for one thing at the right: what is new, a near date or the state. Broken goes before them all.
    const [corner = "", cornerInk] = isMinimal
      ? told && props.state !== "broken" ? [told.word, ink[told.ink]] : props.isUrgent && props.corner && props.state !== "broken" ? [props.corner, ink.accent] : [state.word, ink[state.ink]]
      : [props.corner, props.isUrgent ? ink.accent : ink.mute];
    const below = isMinimal ? "" : (props.below ?? "");
    const isBanded = isOwn && look.band !== undefined;
    const wide = isBanded ? width - 7 : width;
    const nameWide = Math.floor(wide - PART.gutter - linkWidth(props.id));
    const edge = corner ? measure(corner, SIZE.small) + 10 : 0;
    const title = lines(props.name, 5, 2, nameWide - edge, SIZE.title, props.isQuiet ? ink.text : ink.strong, isFocus ? BOLD : "", isFocus ? 99 : 1);
    const isBent = look.hasBend && !isFocus;
    const hasUnder = !isMinimal && (props.line !== undefined || told !== undefined) && (isOwn || told !== undefined || !look.isOneLine);
    // Each word of a state keeps together, so that it can be coloured as one.
    const says = [...(told ? [told] : []), ...(props.says ?? [state])].map((one) => ({ word: one.word.replace(/ /g, "\u00a0"), color: ink[one.ink], mark: one.mark }));
    // The first word's shape stands before it.
    const art = says[0]?.mark ? ICONS[says[0].mark] : undefined;
    const underAt = PART.gutter + (isBent ? PART.indent : isFocus ? 0 : 4);
    const markWide = art ? art[0]!.length * 2 + 6 : 0;
    const mark = art ? pixels(art, underAt, 10 - art.length * 2, 2, says[0]!.color) : "";
    const underWide = wide - (below ? measure(below, SIZE.small) + 10 : 0);
    const drawn = lines([...says.map((one) => one.word), props.line].filter(Boolean).join(" · "), underAt + markWide, 0, underWide, isFocus ? SIZE.title : SIZE.small, isFocus ? ink.text : look.second, "", isFocus ? 99 : view === "compact" ? 1 : 2);
    const facts = isFocus && props.facts ? lines(props.facts, PART.gutter, drawn.y + 5, wide, SIZE.small, ink.mute) : { svg: "", y: drawn.y };
    const painted = says.reduce((svg, one) => svg.replace(esc(one.word), () => `<tspan fill="${one.color}">${esc(one.word)}</tspan>`), drawn.svg);
    const beside = below ? text(wide, SIZE.small, below, SIZE.small, ink.mute, 'text-anchor="end"') : "";
    const whole = (
      <Box
        key={`row-${props.key}`}
        flexDirection="column"
        gap={isMinimal ? 0.15 : space(SPACE.button)}
        // The band has room at its right alone: its code and name stand in the same columns as those of any other row.
        // The desktop app answers a pointer; VS Code leaves it out. It only colours: what hides until then could never be seen here.
        hover={{ backgroundColor: look.band ?? ink.line }}
        {...(isBanded ? { backgroundColor: look.band, paddingRight: 0.7, paddingY: isMinimal ? 0.1 : 0.25 } : {})}
      >
        <Box flexDirection="column">
          <Box flexDirection="row" flexWrap="nowrap" alignItems="flex-start">
            <Svg width={PART.gutter} source={frame(PART.gutter, 18, markOf(props))} alt="" />
            <Box width={linkWidth(props.id) / UNIT.column} flexShrink={0}>
              <Markdown key={props.key} text={`[\`${props.id}\`](${href})`} onLinkPress={async () => void (await props.onPress())} />
            </Box>
            <Svg
              source={frame(
                nameWide,
                Math.max(18, title.y + 1),
                (told ? animate("change", `<rect y="1" width="${nameWide}" height="${Math.max(17, title.y - 1)}" fill="${ink[told.ink]}"/>`, motion) : "") +
                  (change === "new" || change === "moved" ? animate("enter", title.svg, motion) : title.svg) +
                  (corner ? text(nameWide, 2 + SIZE.title, corner, SIZE.small, cornerInk ?? ink.mute, 'text-anchor="end"') : ""),
              )}
              alt={[props.name, corner].filter(Boolean).join(", ")}
            />
          </Box>
          {hasUnder ? (
            <Svg
              width={wide}
              source={frame(wide, facts.y + (facts.svg ? 4 : 3), beside + (isBent ? bend(PART.gutter + 3, 2, ink.ring) : "") + mark + painted + facts.svg)}
              alt={props.alt ? [told?.word, props.alt].filter(Boolean).join(". ") : [...says.map((one) => one.word), props.line, props.facts, below].filter(Boolean).join(". ")}
            />
          ) : null}
        </Box>
        {props.children}
      </Box>
    );
    return isBanded ? (
      <Box key={`band-${props.key}`} flexDirection="column" flexShrink={0} width={across}>
        {whole}
      </Box>
    ) : (
      whole
    );
  };

  // A label with its text under it, for what an open row adds. Without a text it heads what follows.
  const part = (label: string, said = "") => {
    const name = lines(label, PART.gutter, 0, room, SIZE.small, ink.strong, BOLD);
    const what = lines(said, PART.gutter, name.y, room, SIZE.small, ink.text);
    return <Svg width={room} source={frame(room, said ? what.y + 3 : name.y - 1, name.svg + what.svg)} alt={said ? `${label}: ${said}` : label} />;
  };

  // A step inside an open row: ticked, or a ring in the colour of its state.
  const step = (said: string, isDone: boolean, state: State = "waiting") => {
    const drawn = lines(said, PART.gutter + 16, 2, room, SIZE.small, isDone ? ink.mute : ink.text);
    const mark = isDone ? pixels(ICONS.tick, PART.gutter, 5.5, 2, ink.go) : ring(PART.gutter + 2, 7, ink[STATES[state].ink]);
    return <Svg width={room} source={frame(room, Math.max(18, drawn.y + 1), mark + drawn.svg)} alt={`${isDone ? "Done" : "Open"}: ${said}`} />;
  };

  // How many of a thing's parts are done, under its row: a small bar with its figure in words. `note` is for what else must be known.
  const tally = (done: number, of: number, note = "") => {
    const said = [`${done} of ${of}`, note].filter(Boolean).join(" · ");
    const start = PART.gutter + 4;
    const count = Math.min(of, 10);
    // As with `meter`: never empty once begun, never full before the end.
    const full = done <= 0 ? 0 : done >= of ? count : Math.min(count - 1, Math.max(1, Math.round((done / of) * count)));
    const blocks = Array.from({ length: count }, (_, at) => `<rect x="${start + at * 6}" y="5" width="4" height="6" fill="${at < full ? ink.go : ink.ring}" shape-rendering="crispEdges"/>`).join("");
    return <Svg width={room} source={frame(room, 16, blocks + text(start + count * 6 + 6, 12, clip(said, room - start - count * 6 - 6, SIZE.small), SIZE.small, ink.mute))} alt={`${done} of ${of} done${note ? `, ${note}` : ""}`} />;
  };

  // The parts of an open thing, each with its mark and how it stands under its name; what is done is one quiet line. One drawing, however
  // many there are, so that several open lists stay within what a pane may hold.
  const checklist = (parts: readonly { said: string; note?: string; isDone: boolean; state?: State }[]) => {
    const start = PART.gutter + 16;
    let y = 0;
    const drawn = parts.map(({ said, note = "", isDone, state = "waiting" }) => {
      const top = y;
      const name = lines(isDone && note ? `${said} · ${note}` : said, start, top + 2, room, SIZE.small, isDone ? ink.mute : ink.text);
      const under = !isDone && note ? lines(note, start, name.y, room, SIZE.small, state === "waiting" || state === "held" ? ink.mute : ink[STATES[state].ink]) : name;
      y = Math.max(top + 18, under.y + 3);
      const mark = isDone ? pixels(ICONS.tick, PART.gutter, top + 5.5, 2, ink.go) : ring(PART.gutter + 2, top + 7, ink[STATES[state].ink]);
      return mark + name.svg + (under === name ? "" : under.svg);
    });
    return <Svg width={room} source={frame(room, Math.max(18, y), drawn.join(""))} alt={parts.map((one) => [one.isDone ? `Done: ${one.said}` : one.said, one.note].filter(Boolean).join(", ")).join(". ")} />;
  };

  // The line that closes an open row off from the next.
  const close = () => <Svg width={room} source={frame(room, 5, `<rect x="${PART.gutter}" y="4" width="${room - PART.gutter}" height="1" fill="${ink.line}"/>`)} alt="" />;

  // What stands under a row's name, such as its button: it starts where the name's column does.
  const indent = (children: RenderChildren) => (
    <Box flexDirection="row" paddingLeft={columns(PART.gutter)}>
      {children}
    </Box>
  );

  // A link of its own, in plain words: for what is looked up or asked for now and then. It is drawn in the kit's own letters, for VS Code
  // paints its links in the colours of its theme. The mark says where it leads: on in the panel or chat, or out of it.
  const LEADS = { on: ["#..", ".#.", "..#", ".#.", "#.."], out: [".####", "...##", "..#.#", ".#..#", "#...."] };
  const link = (key: string, said: string, onPress: () => unknown, leads: keyof typeof LEADS = "on") => {
    const long = Math.ceil(measure(said, SIZE.small));
    const wide = long + 18;
    const drawn = text(0, 12, said, SIZE.small, ink.text) + pixels(LEADS[leads], long + 7, 4, 1.5, look.orange);
    // Two press areas high, and no more: a long board is close to what VS Code draws.
    const tall = 2 * CLOSE;
    return pressable(key, wide, tall, <Svg width={wide} source={frame(wide, tall, drawn)} alt={said} />, onPress, wide);
  };
  // A line with one code in it that opens a page, such as a pull request: a real link, so `to` must be https. The code stands where the
  // words have it, or after them.
  const linked = (key: string, said: string, code: string, to: string, options: { x?: number; isMute?: boolean; mark?: string } = {}) => {
    const { x = PART.gutter, isMute = false, mark = "" } = options;
    const color = isMute ? ink.mute : ink.text;
    const piece = (some: string, from: number, wide: number, before = "") => {
      const drawn = lines(some, from, 2, wide, SIZE.small, color);
      return <Svg width={wide} source={frame(wide, Math.max(18, drawn.y + 1), before + drawn.svg)} alt={some} />;
    };
    if (!code) return <Box key={key}>{piece(said, x, room, mark)}</Box>;
    const link = linkWidth(code);
    const [first = "", ...others] = said.split(code);
    const isSplit = others.length > 0 && (first === "" || x + measure(said, SIZE.small) + 20 <= room);
    const before = isSplit ? first.trimEnd() : said;
    const after = isSplit ? others.join(code).trimStart() : "";
    const lead = Math.min(room - link, x + (before ? measure(before, SIZE.small) + 6 : 0));
    return (
      <Box key={key} flexDirection="row" flexWrap="nowrap" alignItems="flex-start">
        {piece(before, x, Math.ceil(lead), mark)}
        <Box width={link / UNIT.column} flexShrink={0}>
          <Markdown key={`link-${key}`} text={`[\`${code}\`](${to})`} />
        </Box>
        {after ? piece(after, 5, Math.floor(room - lead - link)) : null}
      </Box>
    );
  };
  // The mark of a step, for `linked`.
  const stepMark = (isDone: boolean, x: number, color: keyof Ink) => (isDone ? pixels(ICONS.tick, x, 5.5, 2, ink.go) : ring(x + 2, 7, ink[color]));

  // Buttons that belong to the line above them, led to by a bent line.
  const under = (key: string, buttons: RenderChildren) => (
    <Box key={key} flexDirection="row" flexWrap="nowrap" alignItems="flex-start">
      <Svg width={PART.indent} source={frame(PART.indent, 17, bend(0, 3, ink.ring))} alt="" />
      <Box flexDirection="row" flexWrap="wrap" gap={Math.max(space(SPACE.button), rows(PART.press - PART.control))} alignItems="center">
        {buttons}
      </Box>
    </Box>
  );

  // One of several, as buttons. The one in use has a tick before its word, as colour never speaks alone, and a screen reader hears it.
  const choice = <T,>(key: string, options: readonly (readonly [T, string])[], chosen: T, onChoose: (value: T) => unknown) =>
    under(key, options.map(([value, label]) => button(`${key}-${String(value)}`, value === chosen ? `\u2713\u00a0${label}` : label, () => onChoose(value), { isChosen: value === chosen })));

  // A setting: its words, bright while it is on, and its switch; its choices go under it.
  const setting = (key: string, label: string, isOn: boolean, onPress: () => unknown, children?: RenderChildren) => (
    <Box key={`setting-${key}`} flexDirection="column" gap={space(SPACE.setting)}>
      {line([words(label, { isMute: !isOn }), toggle(key, isOn, onPress)])}
      {children}
    </Box>
  );

  // The card at the top: the pane's name in its frame, the bot in its mood, and beside them two facts.
  const card = (props: CardProps) => {
    const { title, note = "", next, stand } = props;
    const isWide = width >= PART.cardSplit;
    const half = isWide ? 146 : width;
    const height = isWide ? 134 : 220;
    const left = isWide ? half + 12 : 14;
    const right = width - 10;
    const y = isWide ? 0 : 92;
    const nameWide = measure(title, SIZE.title);
    const lineEnd = 24 + nameWide + (note ? 8 + measure(note, SIZE.small) : 0);
    const rule = `stroke="${look.rule}"`;
    const middle = 'text-anchor="middle"';
    const body =
      `<rect x="0.5" y="7.5" width="${width - 1}" height="${height - 8}" fill="none" stroke="${look.frame}"/>` +
      `<rect x="12" y="0" width="${lineEnd - 12}" height="16" fill="${look.back}"/>` +
      text(18, 11, title, SIZE.title, look.orange, BOLD) +
      text(26 + nameWide, 11, note, SIZE.small, ink.mute) +
      text(half / 2, 36, props.greeting, SIZE.title, ink.strong, `${BOLD} ${middle}`) +
      bot(look, half / 2 - 32, isWide ? 58 : 52, props.mood, { isStill: isStill || isResting, hasFlag, shape }) +
      (isWide ? text(half / 2, 118, clip(props.caption, half - 12, SIZE.small), SIZE.small, ink.mute, middle) : "") +
      `<path d="${isWide ? `M${half} 16 V${height - 9}` : `M14 102.5 H${right}`}" ${rule}/>` +
      text(left, y + 30, next.label, SIZE.small, next.isHot ? ink.accent : look.head, BOLD) +
      wrap(next.said, right - left, SIZE.small, 2).map((one, at) => text(left, y + 46 + at * 14, one, SIZE.small, next.isHot ? ink.text : ink.mute)).join("") +
      text(left, y + 86, stand.label, SIZE.small, look.head, BOLD) +
      (stand.lines.length === 1 ? wrap(stand.lines[0]!, right - left, SIZE.small, 2) : stand.lines.slice(0, 2)).map((one, at) => text(left, y + 102 + at * 15, clip(one, right - left, SIZE.small), SIZE.small, ink.text).replace(/: (\d+)</, `: <tspan fill="${look.figure}" font-weight="600">$1</tspan><`)).join("");
    return <Svg width={width} source={frame(width, height, body)} alt={`${[title, note].filter(Boolean).join(", ")}. ${props.caption}. ${next.label}: ${next.said}. ${stand.label}: ${stand.lines.join(", ")}`} />;
  };

  // One quiet line under every header parts it from the list.
  // `isWordsOnly`: where the bot is drawn above them.
  const facts = (props: StripProps, isWordsOnly = false) => {
    const { title, note = "", mood, head, line: said, count } = props;
    const isWide = width >= PART.cardSplit;
    const isLow = isWide || isWordsOnly;
    // On its plate the headline is a little larger than a task's name, so that it reads first.
    // The figure keeps clear of the plate's edge, and of the floor where that runs under it.
    const [side, up] = isLow ? [34, isWordsOnly ? 0 : 1] : [34, -4];
    const right = width - (isLow && count ? 36 + side : 10);
    // What does not fit on one line goes on in a second. Beside or under a picture there is room for both; else the plate grows.
    const x = !isWordsOnly && isWide ? 106 : 10;
    const isLong = measure(said, SIZE.small) > right - x;
    const y = (isWordsOnly ? 21 : isWide ? 25 : 71) - (isLong && isLow ? 6 : 0);
    const height = isLow ? 56 : isLong ? 110 : 96;
    const middle = 'text-anchor="middle"';
    const body =
      // At three quarters its pixels stay whole. It needs room on both sides: for its flag, and for the edge it knocks on.
      (isWordsOnly ? "" : `<g transform="translate(24 11) scale(.75)">${bot(look, 0, 0, mood, { isStill: isStill || isResting, hasFlag, shape })}</g>`) +
      text(x, y, clip(head, right - x, SIZE.head), SIZE.head, ink.strong, BOLD) +
      lines(said, x, y + 17 - SIZE.small, right, SIZE.small, props.isHot ? ink.text : ink.mute, "", 2).svg +
      (count
        ? text(width - side, up + 26, String(count.n), SIZE.figure, count.n > 0 ? ink.accent : ink.mute, `${BOLD} ${middle}`) +
          text(width - side, up + 41, count.label, SIZE.small, ink.mute, middle)
        : "");
    return { body, height, alt: `${[title, note].filter(Boolean).join(", ")}. ${[head, said, count ? `${count.n} ${count.label}` : ""].filter(Boolean).join(". ")}` };
  };
  // What every header stands on: a raised plate with cut corners, lit along its top and dark along its foot. `inside`: its floor.
  const plate = (height: number, inside = "") => {
    const foot = height - 4;
    return (
      `<g class="plate"><path d="M2 0H${width - 2}V2H${width}V${foot}H0V2H2Z" fill="${ink.mute}" opacity=".1"/>` +
      `<path d="M2 0H${width - 2}V1H2Z" fill="${ink.mute}" opacity=".3"/>` +
      `<path d="M0 ${foot}H${width}V${height - 2}H${width - 2}V${height}H2V${height - 2}H0Z" fill="${look.rule}"/>${inside}</g>`
    );
  };
  const floor = (from: number, to: number, far = width) => `<path class="floor" d="M0 ${from}H${far}V${to}H0Z" fill="${ink.mute}" opacity=".14"/>`;
  // Under the bot of the strip. Beside the words the floor ends in a wall; above them it goes from end to end.
  const roomOf = (foot: number, mood: Mood) => {
    const isWide = width >= PART.cardSplit;
    // To knock, the bot steps up to the wall, and its shadow goes with it. The one that hovers brings its own shadow.
    const under = mood === "knock" ? 46 : 28;
    return (
      (isWide ? floor(42, foot, 94) : floor(42, 52)) +
      (shape === "hover" ? "" : `<path class="shadow" d="M${under} 43h36v2h-36Z" fill="#000" opacity=".3"/>`) +
      (isWide ? `<path d="M94 1V${foot}" stroke="${look.rule}" stroke-width="2"/>` : "")
    );
  };
  const strip = (props: StripProps) => {
    const { body, height, alt } = facts(props);
    return <Svg width={width} source={frame(width, height + 4, plate(height + 4, roomOf(height, props.mood)) + body)} alt={alt} />;
  };

  const walkOf = (mood: Mood, clock: number) => {
    const far = Math.max(0, room - 66);
    const goes = WALKS.includes(mood) && !isStill && !isResting;
    return (
      `<g class="walk"><g class="place" transform="translate(${14 + (goes ? 0 : strolled(far, clock))} 34) scale(.5)">${bot(look, 0, 0, mood, { isStill: isStill || isResting, hasFlag, shape, isWalking: goes, isRoaming: goes })}</g></g>` +
      (isStill || isResting ? "" : moving(`.stroll{animation:none}${goes ? roaming(far, clock, mood, shape !== "dog") : ""}`))
    );
  };

  // The day as blocks, and the bot at its place on it: the last one, when all is done. The bot walks
  // a little to both sides of that place, and stands at it when it rests.
  const trackOf = (track: Track, total: number, mood: Mood, clock = 0) => {
    const [left, span] = [14, room - 28];
    // More tasks than there is room for: each block stands for some, and no kind of task is lost.
    const share = Math.max(1, total / Math.floor(span / 5));
    const blocks = (["done", "running", "broken", "needs", "waiting"] as const).flatMap((kind) =>
      Array.from({ length: track[kind] > 0 ? Math.max(1, Math.floor(track[kind] / share)) : 0 }, () => kind),
    );
    const step = Math.min(31, Math.floor(span / Math.max(1, blocks.length)));
    const wide = step - Math.min(3, Math.ceil(step / 5));
    const fill = { done: ink.go, running: ink.fresh, broken: ink.bad, needs: ink.accent, waiting: ink.line };
    const at = left + Math.max(0, Math.min(blocks.length - 1, blocks.filter((kind) => kind === "done").length)) * step + wide / 2 - 16;
    const x = Math.round(Math.max(left, Math.min(room - 52, at)));
    return (
      (blocks.length > 0
        ? blocks.map((kind, n) => `<rect class="block-${kind}" x="${left + n * step}" y="54" width="${wide}" height="4" fill="${fill[kind]}"/>`).join("")
        : `<rect x="${left}" y="54" width="${span}" height="4" fill="${ink.line}"/>`) +
      `<g class="walk"><g class="place" transform="translate(${x} 34) scale(.5)">${bot(look, 0, 0, mood, { isStill: isStill || isResting, hasFlag, shape, isWalking: WALKS.includes(mood) && !isStill && !isResting })}</g></g>` +
      (isStill || isResting ? "" : moving(`.stroll{animation:none}${WALKS.includes(mood) ? walking(x - left, room - 52 - x, clock, shape === "dog") : ""}`))
    );
  };

  // The whole pane in one line, for the place above the message box. It takes its slides in turn, one drawing and no redraw; a bot that
  // holds still, or a user who wants less motion, stays on the first. With `track` the day lies under the words, a block for each task:
  // done, running, broken, the user's own, waiting. The bot stands at the first that is not done, so its place says how far the day is.
  // `at`: the clock in seconds, for its walk. Without a track it then has the whole line under the words to itself, from end to end; where
  // its mood holds it, it stands where it was at that time. With neither, it stands before the words.
  const folded = (key: string, slides: readonly (string | Slide)[], mood: Mood, onUnfold: () => unknown, options: { alt?: string; track?: Track; at?: number } = {}) => {
    const { alt, track, at } = options;
    const walks = !track && at !== undefined;
    const lead = track || walks ? 0 : 46;
    const end = 'text-anchor="end"';
    const taken = (one: string) => (one ? measure(one, SIZE.small) + 8 : 0);
    const total = track ? track.done + track.running + track.broken + track.needs + track.waiting : 0;
    const far = track && total > 0 ? `${track.done} of ${total}` : "";
    const day = room >= 240 ? far : "";
    const things = slides.filter((one) => typeof one !== "string");
    const draw = (one: string | Slide) => {
      if (typeof one === "string") return text(lead + 2, 18, clip(one, room - lead - 2 - taken(day), SIZE.title), SIZE.title, ink.strong);
      // With a track the day has this corner.
      const place = track ? day : things.length > 1 ? `${things.indexOf(one) + 1}/${things.length}` : "";
      // In a narrow place: the code for its name, and a corner only when it is near.
      const isWide = room >= 360;
      const corner = isWide || one.isUrgent ? (one.corner ?? "") : "";
      const left = room - lead - 20 - taken(place) - taken(corner);
      // A long name gives way, so that what comes next still shows.
      const lineRoom = Math.min(measure(` ${one.line}`, SIZE.title), left * 0.55);
      const named = !isWide && one.id ? one.id : clip(`${[one.id, one.name].filter(Boolean).join("  ")}:`, left - lineRoom, SIZE.title);
      const said = clip(`${named} ${one.line}`, left, SIZE.title);
      const name = text(lead + 20, 18, said.slice(0, named.length), SIZE.title, ink.strong);
      const code = esc(one.id ?? "");
      return (
        `<g transform="translate(${lead} 5)">${markOf(one)}</g>` +
        (code ? name.replace(`>${code}`, () => `><tspan fill="${ink.id}">${code}</tspan>`) : name).replace("</text>", () => `<tspan fill="${ink.mute}">${esc(said.slice(named.length))}</tspan></text>`) +
        text(room - taken(place), 18, corner, SIZE.small, one.isUrgent ? ink.accent : ink.mute, end) +
        (track ? "" : text(room, 18, place, SIZE.small, ink.mute, end))
      );
    };
    const shown = isStill ? slides.slice(0, 1) : slides;
    const first = slides[0] ?? "";
    return line([
      <Svg
        width={room}
        source={frame(
          room,
          track ? 58 : walks ? 54 : 26,
          (track
            ? trackOf(track, total, mood, at) + (day ? text(room, 18, day, SIZE.small, ink.mute, end) : "")
            : walks
            ? walkOf(mood, at)
            : `<g transform="translate(11 9) scale(.375)">${bot(look, 0, 0, mood, { isStill: isStill || isResting, hasFlag, shape })}</g>`) +
            turning(shown.length) +
            shown.map((one, n) => `<g class="slide slide-${n}">${draw(one)}</g>`).join(""),
        )}
        alt={[alt ?? (typeof first === "string" ? first : `${first.name}: ${first.line}`), far && `${far} done`].filter(Boolean).join(". ")}
      />,
      arrow(key, false, onUnfold),
    ]);
  };

  // A drawing that can be pressed. A drawing hears no press, so links of blanks lie over it; `onPress` hears how far from the left and from the top. The Box
  // before it has no width, so both begin at the same place. VS Code paints its pictures above what is not placed; the clear one among the
  // links places them too, and above it.
  // Only the middle of each link is seen: VS Code may underline it, and lines would run over the bots. It leaves no gap between them either.
  // `skipped` rows at the top hear no press: each costs room, see limits.ts.
  const [CLEAR, CLOSE] = [20, 8];
  const pressable = (key: string, wide: number, tall: number, picture: RenderChildren, onPress: (x: number, y: number) => unknown, clear = CLEAR, skipped = 0) => {
    const count = Math.ceil(wide / clear - 0.01);
    const blank = `[${"\u00a0".repeat(Math.ceil(clear / 3) + 1)}](${href})`;
    return (
      <Box key={`${key}-all`} flexDirection="row" flexWrap="nowrap" flexShrink={0} width={columns(wide)} height={rows(tall)}>
        <Box flexWrap="nowrap" flexShrink={0} width={0}>
          <Box flexShrink={0} width={columns(wide)}>{picture}</Box>
        </Box>
        <Box key={`${key}-over`} flexDirection="row" flexWrap="nowrap" flexShrink={0} width={columns(wide)} height={rows(tall)} overflow="hidden">
          <Svg width={1} source={frame(1, 1, "")} alt="" />
          {Array.from({ length: count }, (_, at) => (
            <Box key={`${key}-column-${at}`} flexDirection="column" flexWrap="nowrap" flexShrink={0} width={columns(clear)} height={rows(tall)} overflow="hidden">
              {skipped > 0 ? <Box key={`${key}-skip-${at}`} flexShrink={0} height={rows(skipped * CLOSE)} /> : null}
              {Array.from({ length: Math.ceil(tall / CLOSE) - skipped }, (_, n) => n + skipped).map((down) => (
                <Box key={`${key}-cell-${at}-${down}`} flexShrink={0} width={columns(clear)} height={rows(CLOSE)} overflow="hidden" flexDirection="column" flexWrap="nowrap" justifyContent="center">
                  <Box flexShrink={0}>
                    <Markdown key={`${key}-${at}-${down}`} text={blank} onLinkPress={async () => void (await onPress(1 + (at + 0.5) * clear, (down + 0.5) * CLOSE))} />
                  </Box>
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      </Box>
    );
  };

  // The bot with a child for each agent at work: as the head of the panel, or as the line above the message box. `onAsk` hears who was
  // pressed: a child's id, or PARENT. `focus` is who answers now.
  const ofFamily = (wide: number, focus?: Focus) => ({ look, shape, width: wide, isStill, clock: Date.now() / 1000, focus });
  type Asking = { focus?: Focus; onAsk?: (id: string) => unknown };
  const asks = (key: string, kids: readonly Kid[], kind: Head | FamilyLine, wide: number, drawn: Drawn, { focus, onAsk }: Asking) => {
    const picture = <Svg width={wide} source={drawn.source} alt={drawn.alt} />;
    return onAsk ? pressable(key, wide, drawn.height, picture, (x, y) => { const id = familyAt(ofFamily(wide, focus), kids, kind, x, y); return id ? onAsk(id) : undefined; }) : picture;
  };
  // A header of agents stands on the same plate as the one with the bot alone, a little in from its edges.
  const INSET = 8;
  const inner = width - 2 * INSET;
  const onPlate = (drawn: Drawn, ground: number, more = "", tall = 8): Drawn => {
    const height = drawn.height + tall;
    return { source: frame(width, height, plate(height, ground > 0 ? floor(ground, height - 4) : "") + `<g transform="translate(${INSET} 0)">${drawn.source}</g>` + more), height, alt: drawn.alt };
  };
  const family = (kids: readonly Kid[], choice: HeadChoice = "clean", { focus, onAsk }: Asking = {}) => {
    const head = headFor(kids, choice, inner, focus?.id);
    // Where they stand on a bare line, that line is the front of a floor; the others bring a place of their own.
    const drawn = onPlate(familyHead(ofFamily(inner, focus), kids, head), head === "clean" || head === "words" ? 57 : 0);
    const picture = <Svg width={width} source={drawn.source} alt={drawn.alt} />;
    if (!onAsk) return picture;
    return pressable("family", width, drawn.height, picture, (x, y) => { const id = familyAt(ofFamily(inner, focus), kids, head, x - INSET, y); return id ? onAsk(id) : undefined; });
  };
  // The team in its workshop, see team.ts. Each can be pressed where it stands; `note` is the one line of words under them, and `scene`
  // the play they give and since when, see plays.ts.
  const team = (key: string, mates: readonly Mate[], note: string, onAsk: (id: Mate["id"]) => unknown, scene?: { play: Play; at: number }) => {
    const drawn = workshop(look, shape, mates, width, { isStill, isResting, clock: Date.now() / 1000, ...(scene ? { play: scene.play, age: Math.max(0, Date.now() - scene.at) / 1000 } : {}) });
    return (
      <Box key={key} flexDirection="column" gap={SPACE.setting}>
        {pressable(key, width, drawn.height, <Svg width={width} source={drawn.source} alt={drawn.alt} />, (x, y) => { const id = mateAt(mates, width, x, y); return id ? onAsk(id) : undefined; }, placeOf(mates.length, width), 3)}
        {words(note, { isMute: mates.every((one) => one.act === "rest") })}
      </Box>
    );
  };
  // The same place with nobody at work, and under it what the strip would say, over one line.
  const home = (head: "house" | "yard", said: StripProps) => {
    const place = homeAlone({ ...ofFamily(inner), isStill: isStill || isResting }, head, said.mood, { hasFlag });
    const { body, height, alt } = facts(said, true);
    const drawn = onPlate(place, 0, `<g transform="translate(0 ${place.height})">${body}</g>`, height);
    return <Svg width={width} source={drawn.source} alt={`${alt}. ${place.alt}`} />;
  };
  const foldedFamily = (key: string, kids: readonly Kid[], kind: FamilyLine, onUnfold?: () => unknown, asking: Asking = {}) =>
    line([asks(`${key}-family`, kids, kind, room, familyLine(ofFamily(room, asking.focus), kids, kind), asking), onUnfold ? arrow(key, false, onUnfold) : null]);
  // What the one that was pressed says: a bubble whose tail points at it, and its buttons.
  const answer = (key: string, kids: readonly Kid[], choice: HeadChoice | FamilyLine, focus: Focus, name: string, said: readonly string[], buttons: RenderChildren) => {
    const kind = choice === "auto" ? headFor(kids, choice, inner, focus.id) : choice;
    const isLine = (FAMILY_LINES as readonly string[]).includes(kind);
    const wide = isLine ? room : width;
    const stands = isLine ? familyPlace(ofFamily(room, focus), kids, kind, focus.id) : INSET + familyPlace(ofFamily(inner, focus), kids, kind, focus.id);
    const tail = Math.round(Math.max(12, Math.min(wide - 12, stands)));
    let y = 13;
    const body = [name, ...said].filter(Boolean).map((one, at) => {
      const drawn = lines(one, 12, y, wide - 12, SIZE.small, at === 0 ? ink.strong : ink.text, at === 0 ? BOLD : "", 3);
      y = drawn.y + 2;
      return drawn.svg;
    }).join("");
    const tall = Math.round(y + 7);
    const bubble =
      `<rect x="0.5" y="6.5" width="${wide - 1}" height="${tall - 7}" fill="${look.back}" stroke="${ink.ring}"/>` +
      [0, 1, 2].map((at) => `<rect x="${tail - 6 + 2 * at}" y="${5 - 2 * at}" width="${12 - 4 * at}" height="2" fill="${ink.ring}"/>`).join("");
    return (
      <Box key={key} flexDirection="column" gap={space(SPACE.button)}>
        <Svg width={wide} source={frame(wide, tall, bubble + body)} alt={[name, ...said].filter(Boolean).join(" ")} />
        {under(`${key}-buttons`, buttons)}
      </Box>
    );
  };

  // The first line above the message box, once it is unfolded: how much there is, and how old it is.
  const headline = (said: string, note = "", wide = room) => (
    <Svg width={wide} source={frame(wide, 20, text(0, 14, said, SIZE.title, ink.strong, BOLD) + (wide >= 230 ? text(wide, 14, note, SIZE.small, ink.mute, 'text-anchor="end"') : ""))} alt={[said, note].filter(Boolean).join(", ")} />
  );

  // The bot on its own.
  // `isAwake`: it moves though the others rest, as a sample of itself.
  const mascot = (mood: Mood, isAwake = false) => <Svg width={140} source={frame(140, 60, bot(look, 30, 16, mood, { isStill: isStill || (isResting && !isAwake), shape }))} alt={`The bot: ${mood}`} />;

  // The bot says something: an empty list, a first run, one question. Its buttons go under the words. One in a pane, at most.
  const say = (key: string, said: string, mood: Mood, buttons?: RenderChildren) => {
    // A narrow pane has the bubble under the bot.
    const isNarrow = room < 270;
    const [x, y] = isNarrow ? [0, 72] : [142, 4];
    const drawn = lines(said, x + 12, y + 9, room - 10, SIZE.small, ink.text);
    const tall = Math.max(38, drawn.y + 9);
    const height = Math.max(64, tall + 2);
    // The bubble's tail, in steps of three pixels, points at the bot.
    const tail = [0, 1, 2]
      .map((at) =>
        isNarrow
          ? `<rect x="${66 + 3 * at}" y="${y - 3 * (at + 1)}" width="${9 - 3 * at}" height="3" fill="${ink.ring}"/>`
          : `<rect x="${x - 3 * (at + 1)}" y="${24 + 3 * at}" width="3" height="${9 - 3 * at}" fill="${ink.ring}"/>`,
      )
      .join("");
    return (
      <Box key={key} flexDirection="column" gap={space(SPACE.button)}>
        <Svg
          width={room}
          source={frame(room, height, bot(look, 38, 20, mood, { isStill: isStill || isResting, shape }) + tail + `<rect x="${x + 0.5}" y="${y + 0.5}" width="${room - x - 1}" height="${tall - y - 1}" fill="${look.back}" stroke="${ink.ring}"/>` + drawn.svg)}
          alt={said}
        />
        {buttons ? under(`${key}-buttons`, buttons) : null}
      </Box>
    );
  };

  // Something the user should know, that stays until it is over or dismissed. It stands where the thing it is about is.
  const notice = (props: NoticeProps) => {
    const tone = TONES[props.tone];
    const art = ICONS[tone.mark];
    // Room for the widest shape, with a little space after it.
    const start = PART.gutter + 4;
    const more = [props.cause, props.fix].filter(Boolean).join(" ");
    const title = lines(props.problem, start, 1, room, SIZE.small, ink.strong, BOLD);
    const rest = more ? lines(more, start, title.y + 1, room, SIZE.small, ink.text) : title;
    const tall = Math.max(18, rest.y + 2);
    const buttons = [
      props.action ? button(`${props.key}-action`, props.action.label, props.action.onPress) : null,
      props.onDismiss ? button(`${props.key}-dismiss`, "Dismiss", props.onDismiss) : null,
    ].filter((one) => one !== null);
    return (
      <Box key={props.key} flexDirection="column" gap={space(SPACE.button)}>
        <Svg
          width={room}
          source={frame(room, tall, `<rect width="2" height="${tall}" fill="${ink[tone.ink]}"/>` + pixels(art, 11 - art[0]!.length, 7 - art.length + 1, 2, ink[tone.ink]) + title.svg + (more ? rest.svg : ""))}
          alt={[tone.word, props.problem, more].filter(Boolean).join(". ").replace(/\.\. /g, ". ")}
        />
        {buttons.length > 0 ? <Box flexDirection="row" flexWrap="wrap" gap={space(SPACE.button)} paddingLeft={columns(start)}>{buttons}</Box> : null}
      </Box>
    );
  };

  // What stands where a list would be: nothing yet, still loading, failed, or all done; and the one thing to do about it.
  const blank = (props: BlankProps) => {
    const { key, kind, title, hint = "", action } = props;
    const press = action ? button(`${key}-action`, action.label, action.onPress) : null;
    if (props.hasBot) return say(key, [title, hint].filter(Boolean).join(" "), BLANKS[kind], press);
    const name = lines(title, 0, 1, room, SIZE.title, ink.strong, BOLD);
    const more = hint ? lines(hint, 0, name.y + 1, room, SIZE.small, ink.mute) : { svg: "", y: name.y };
    return (
      <Box key={key} flexDirection="column" gap={space(SPACE.button)}>
        <Svg width={room} source={frame(room, Math.max(18, more.y + 2), name.svg + more.svg)} alt={[title, hint].filter(Boolean).join(" ")} />
        {press}
      </Box>
    );
  };

  // While a list is on its way: grey blocks where its rows will be.
  const skeleton = (count = 3, alt = "Loading") => {
    const tall = 40;
    const one = (at: number) => {
      const y = at * tall;
      const bar = (x: number, top: number, share: number) => `<rect x="${x}" y="${y + top}" width="${Math.round((room - x) * share)}" height="8" fill="${ink.line}"/>`;
      return animate("load", `<rect x="2" y="${y + 4}" width="11" height="11" fill="${ink.line}"/>` + bar(PART.gutter, 5, [0.55, 0.7, 0.45][at % 3]!) + bar(PART.gutter, 21, [0.85, 0.6, 0.75][at % 3]!), motion, at * 2);
    };
    return <Svg width={room} source={framed(room, count * tall, Array.from({ length: count }, (_, at) => one(at)).join(""))} alt={alt} />;
  };

  // While the whole pane is on its way: the bot, its name, what goes on, and four blocks that light up in turn. One drawing.
  const splash = (name: string, said: string) => {
    const middle = room / 2;
    const block = (at: number) => animate("load", `<rect x="${Math.round(middle) - 22 + at * 12}" y="124" width="8" height="8" fill="${look.orange}" shape-rendering="crispEdges"/>`, motion, at * 1.5);
    const word = (y: number, one: string, size: number, fill: string, extra = "") => text(middle, y, one, size, fill, `text-anchor="middle" ${extra}`);
    return (
      <Box key="splash" flexDirection="column" flexShrink={0} paddingY={rows(48)}>
        <Svg
          width={room}
          source={framed(room, 140, `<g transform="translate(${Math.round(middle - 62)} 0)">${bot(look, 30, 16, "work", { isStill: isStill || isResting, shape })}</g>` + word(86, name, SIZE.head, ink.strong, BOLD) + word(106, said, SIZE.small, ink.mute) + [0, 1, 2, 3].map(block).join(""))}
          alt={`${name}. ${said}`}
        />
      </Box>
    );
  };

  // What happened, the newest first, down one line. One drawing, however long.
  const timeline = (happenings: readonly Happening[]) => {
    const rail = 5;
    const start = 16 + measure("00:00", SIZE.small) + 8;
    let y = 0;
    const drawn = happenings.map((one, at) => {
      const top = y;
      const said = lines(one.said, start, top, room, SIZE.small, one.isNew ? ink.strong : ink.text, "", 2);
      y = said.y + 5;
      const color = ink[one.ink ?? "mute"];
      const art = one.mark ? ICONS[one.mark] : undefined;
      const mark = art
        ? `<rect x="0" y="${top + 1}" width="11" height="12" fill="${look.back}"/>` + pixels(art, rail - art[0]!.length + 0.5, top + 7 - art.length, 2, color)
        : `<rect x="${rail - 2}" y="${top + 4}" width="5" height="5" fill="${color}"/>`;
      const body = text(16, top + SIZE.small, one.at, SIZE.small, ink.mute) + said.svg;
      return mark + (one.isNew ? animate("enter", body, motion, at) : body);
    });
    return (
      <Svg
        width={room}
        source={frame(room, Math.max(16, y), `<rect x="${rail}" y="4" width="1" height="${Math.max(0, y - 16)}" fill="${ink.line}"/>` + drawn.join(""))}
        alt={happenings.map((one) => `${one.at}, ${one.said}`).join(". ")}
      />
    );
  };

  // More that can be done with a thing. A pane has no layer to float over it, so the menu opens in place, under its button.
  const menu = (key: string, isOpen: boolean, onToggle: () => unknown, actions: readonly { key: string; label: string; onPress: Press }[], label = "More") => (
    <Box key={`menu-${key}`} flexDirection="column" gap={space(SPACE.setting)}>
      <Box flexDirection="row" flexWrap="nowrap">{button(key, isOpen ? "Less" : label, onToggle, { isChosen: isOpen })}</Box>
      {isOpen ? reveal(() => under(`${key}-items`, actions.map((one) => button(one.key, one.label, one.onPress)))) : null}
    </Box>
  );

  // How much of something is used or done, 0 to 1, in square blocks, with its figure in words: colour alone says nothing.
  const meter = (label: string, share: number, options: { said?: string; state?: State } = {}) => {
    const part = Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : 0;
    const said = options.said ?? `${Math.round(part * 100)}%`;
    const step = 8;
    const count = Math.max(1, Math.floor(room / step));
    // Never empty once begun, never full before the end.
    const full = part === 0 ? 0 : part === 1 ? count : Math.min(count - 1, Math.max(1, Math.round(part * count)));
    const color = options.state ? ink[STATES[options.state].ink] : look.orange;
    const blocks = Array.from({ length: count }, (_, at) => `<rect x="${at * step}" y="19" width="6" height="6" fill="${at < full ? color : ink.line}"/>`).join("");
    return (
      <Svg
        width={room}
        source={frame(room, 27, text(0, 12, clip(label, room - measure(said, SIZE.small) - 10, SIZE.small), SIZE.small, ink.text) + text(count * step - 2, 12, said, SIZE.small, ink.mute, 'text-anchor="end"') + blocks)}
        alt={`${label}: ${said}`}
      />
    );
  };

  // ---------- forms: VS Code's own fields, in the colours of its theme ----------

  // The name over a field, and what stands under it. A field has no place for a name that is drawn, so its placeholder tells a screen
  // reader what it is for.
  const labelled = (key: string, label: string, control: RenderChildren, { hint = "", error = "" }: { hint?: string; error?: string } = {}) => {
    const start = error ? 10 : 0;
    const under = lines(error || hint, start, 0, room, SIZE.small, error ? ink.text : ink.mute);
    return (
      <Box key={`field-${key}`} flexDirection="column" gap={space(SPACE.setting)} width={across} flexShrink={0}>
        <Svg width={room} source={frame(room, 16, text(0, 12, clip(label, room, SIZE.small), SIZE.small, ink.strong, BOLD))} alt={label} />
        <Box flexDirection="row" flexWrap="nowrap" flexShrink={0} width={columns(room)}>{control}</Box>
        {error || hint ? <Svg width={room} source={frame(room, Math.max(16, under.y + 2), (error ? pixels(ICONS.stop, 2, 3, 2, ink.bad) : "") + under.svg)} alt={error ? `${TONES.failed.word}. ${error}` : hint} /> : null}
      </Box>
    );
  };
  const field = (props: FieldProps) => {
    const { key, label, placeholder = label, onSubmit, onInput } = props;
    return labelled(
      key,
      label,
      <Input
        key={key}
        placeholder={placeholder}
        {...(props.value === undefined ? {} : { value: props.value })}
        {...(props.rows === undefined ? {} : { rows: Math.max(1, Math.round(props.rows)) })}
        {...(props.submitLabel ? { submitLabel: props.submitLabel } : {})}
        {...(onInput ? { onInput: (value: string) => void onInput(value) } : {})}
        onSubmit={(value) => void onSubmit(value)}
      />,
      props,
    );
  };
  // Looks for something in a list while the user types, and says how much of it is left.
  const search = (key: string, label: string, value: string, onSearch: (value: string) => unknown, count?: { found: number; of: number }) =>
    field({
      key, label, value, placeholder: label, onInput: onSearch, onSubmit: onSearch,
      ...(count && value.trim() ? { hint: count.found === 0 ? `Nothing found in ${count.of}` : `${count.found} of ${count.of} found` } : {}),
    });
  // One of many. Up to four or so stand better as a `choice`, where all can be seen.
  const select = <T extends string>(key: string, label: string, options: readonly (readonly [T, string])[], chosen: T, onChoose: (value: T) => unknown, hint = "") =>
    labelled(key, label, options.length > 0 ? <Select key={key} options={options.map(([value, said]) => ({ value, label: said }))} value={chosen} onSelect={(value) => void onChoose(value as T)} /> : words("Nothing to choose from", { isMute: true }), { hint });

  // ---------- code and calls ----------

  const coded = (key: string, title: string, note: string, onCopy: Press | undefined, body: RenderChildren) => {
    const copyWide = onCopy ? PART.button + 12 : 0;
    const wide = room - copyWide;
    const noteAt = measure(title, SIZE.small) + 8;
    return (
      <Box key={key} flexDirection="column" gap={space(SPACE.setting)} width={across} flexShrink={0}>
        {title || onCopy
          ? line([
              <Svg width={wide} source={frame(wide, 16, text(0, 12, clip(title, wide, SIZE.small), SIZE.small, ink.strong, BOLD) + (note && noteAt + measure(note, SIZE.small) <= wide ? text(noteAt, 12, note, SIZE.small, ink.mute) : ""))} alt={[title, note].filter(Boolean).join(", ")} />,
              onCopy ? button(`${key}-copy`, "Copy", onCopy) : null,
            ])
          : null}
        {body}
      </Box>
    );
  };
  // Code, coloured by its language. VS Code gives it no line numbers: say in `note` where it stands.
  const code = (key: string, source: string, options: { language?: string; title?: string; note?: string; onCopy?: Press } = {}) =>
    coded(key, options.title ?? "", options.note ?? "", options.onCopy, <Code source={source} {...(options.language ? { language: options.language } : {})} />);
  // What changed in a file, as `git diff` writes it. Its count is in words too, as colour never speaks alone.
  const diff = (key: string, source: string, options: { title?: string; onCopy?: Press } = {}) => {
    const body = source.slice(Math.max(0, source.search(/^@@ /m))).split("\n");
    const count = (sign: string) => body.filter((one) => one.startsWith(sign)).length;
    return coded(key, options.title ?? "Changes", `${count("+")} added, ${count("-")} removed`, options.onCopy, <Code source={source} format="diff" />);
  };
  // A request or a tool call: what was asked, how it went and how long it took. Its method is a link that opens it.
  const call = (props: CallProps) => {
    const how = CALLS[props.state];
    const color = ink[how.ink];
    const took = props.ms === undefined || !Number.isFinite(props.ms) ? "" : tookOf(Math.max(0, props.ms));
    const nameWide = Math.floor(width - PART.gutter - linkWidth(props.method));
    const said = [how.word, props.status, took].filter(Boolean).join(" · ");
    const mark =
      "mark" in how ? pixels(ICONS[how.mark], how.mark === "tick" ? 2 : 6, 5, 2, color)
      : props.state === "running" ? [0, 1, 2].map((at) => animate("load", `<rect x="${2 + at * 5}" y="8" width="3" height="3" fill="${color}"/>`, motion, at * 1.5)).join("")
      : ring(4, 6, color);
    const under = lines(said, PART.gutter + 4, 0, width, SIZE.small, look.second);
    return (
      <Box key={`call-${props.key}`} flexDirection="column" gap={space(SPACE.button)}>
        <Box flexDirection="column">
          <Box flexDirection="row" flexWrap="nowrap" alignItems="flex-start">
            <Svg width={PART.gutter} source={frame(PART.gutter, 18, mark)} alt="" />
            <Box width={linkWidth(props.method) / UNIT.column} flexShrink={0}>
              <Markdown key={props.key} text={`[\`${props.method}\`](${href})`} onLinkPress={async () => void (await props.onPress())} />
            </Box>
            <Svg width={nameWide} source={frame(nameWide, 18, text(5, 13, clip(props.name, nameWide - 5, SIZE.title), SIZE.title, ink.strong))} alt={props.name} />
          </Box>
          <Svg width={width} source={frame(width, under.y + 3, under.svg.replace(how.word, () => `<tspan fill="${color}">${how.word}</tspan>`))} alt={said} />
        </Box>
        {props.children}
      </Box>
    );
  };

  // ---------- data: one drawing each, see data.ts ----------

  const drawnData = (wide: number, { tall, svg, alt }: { tall: number; svg: string; alt: string }) => <Svg width={wide} source={frame(wide, tall, svg)} alt={alt} />;
  const table = (props: TableProps) => drawnData(room, tableOf(look, room, props));
  const pairs = (all: readonly Pair[]) => drawnData(room, pairsOf(look, room, all));
  const stats = (all: readonly Stat[]) => drawnData(room, statsOf(look, room, all));
  const chart = (props: ChartProps) => drawnData(room, chartOf(look, room, props));

  // ---------- ways through a pane ----------

  // Words that are pressed in the full 24 px, such as a tab.
  const pressedWord = (key: string, said: string, alt: string, wide: number, more: string, color: string, isBold: boolean, onPress: () => unknown) =>
    pressable(key, wide, PART.press, <Svg width={wide} source={frame(wide, PART.press, text(0, 15, said, SIZE.small, color, isBold ? BOLD : "") + more)} alt={alt} />, onPress, wide);
  // The parts of a pane, one shown at a time. The one in use is bold and has a bar under it. A third part of an option is its count.
  const tabs = <T extends string>(key: string, options: readonly (readonly [T, string, number?])[], chosen: T, onChoose: (value: T) => unknown) => (
    <Box key={`tabs-${key}`} flexDirection="row" flexWrap="wrap" flexShrink={0} width={across} columnGap={columns(14)} rowGap={0}>
      {options.map(([value, label, count]) => {
        const isChosen = value === chosen;
        const shown = clip(count === undefined ? label : `${label} ${count}`, room, SIZE.small);
        const wide = Math.ceil(measure(shown, SIZE.small));
        const bar = isChosen ? `<rect y="21" width="${wide}" height="2" fill="${look.orange}" shape-rendering="crispEdges"/>` : "";
        return pressedWord(`${key}-${value}`, shown, [label, count, isChosen ? "shown now" : ""].filter((one) => one !== undefined && one !== "").join(", "), wide, bar, isChosen ? ink.strong : ink.mute, isChosen, () => onChoose(value));
      })}
    </Box>
  );
  // Where the user is, and the way back. The last one is where they are, and is not pressed.
  const crumbs = (key: string, path: readonly (readonly [string, string])[], onGo: (to: string) => unknown) => (
    <Box key={`crumbs-${key}`} flexDirection="row" flexWrap="wrap" flexShrink={0} width={across} columnGap={columns(6)} rowGap={0}>
      {path.map(([to, label], at) => {
        const isHere = at === path.length - 1;
        const shown = clip(label, room - 14, SIZE.small);
        const long = Math.ceil(measure(shown, SIZE.small));
        if (isHere) return <Svg width={long} source={frame(long, PART.press, text(0, 15, shown, SIZE.small, ink.strong, BOLD))} alt={`${label}, you are here`} />;
        return pressedWord(`${key}-${to}`, shown, `Back to ${label}`, long + 12, pixels(LEADS.on, long + 7, 7.5, 1.5, ink.mute), ink.text, false, () => onGo(to));
      })}
    </Box>
  );
  // A long list in parts. At an end the button there is only an outline, so that the other one stays under the mouse.
  const pages = (key: string, at: number, of: number, onGo: (to: number) => unknown) => {
    if (of <= 1) return null;
    const here = Math.min(of, Math.max(1, at));
    const end = (name: string, label: string) =>
      block(`${key}-${name}-edge`, PART.button, PART.control, ink.line, block(`${key}-${name}-face`, PART.button - 2, PART.control - 2, look.back, <Svg width={30} source={frame(30, 14, text(15, 11, label, SIZE.small, ink.mute, 'text-anchor="middle"'))} alt={`${label}: none`} />));
    return (
      <Box key={`pages-${key}`} flexDirection="row" flexWrap="wrap" alignItems="center" flexShrink={0} width={across} gap={space(SPACE.button)}>
        {here > 1 ? button(`${key}-back`, "Back", () => onGo(here - 1)) : end("back", "Back")}
        {here < of ? button(`${key}-next`, "Next", () => onGo(here + 1)) : end("next", "Next")}
        {words(`${here} of ${of}`, { wide: Math.min(room, Math.ceil(measure(`${here} of ${of}`, SIZE.small)) + 4), isMute: true })}
      </Box>
    );
  };

  // The sheet behind everything; open the pane with `backgroundColor: look.back` too, so that it is one colour to its edges.
  const sheet = (children: RenderChildren, isInline = false) => (
    <Box
      flexDirection="column"
      gap={space(isInline ? SPACE.inline : SPACE.section)}
      {...(isInline ? {} : { backgroundColor: look.back, borderStyle: "round" as const, borderColor: look.back, paddingX: SPACE.sheetX, paddingY: SPACE.sheetY })}
    >
      {children}
    </Box>
  );

  return { sheet, card, strip, family, team, home, foldedFamily, answer, folded, headline, tag, heading, section, row, part, step, stepMark, tally, checklist, link, linked, close, indent, setting, choice, under, button, toggle, arrow, refresh, icon, mascot, say, notice, blank, skeleton, splash, spinner, timeline, menu, list, reveal, meter, words, hair, line, field, search, select, code, diff, call, table, pairs, stats, chart, tabs, crumbs, pages, room, width, style };
}
export type Kit = ReturnType<typeof createKit>;
