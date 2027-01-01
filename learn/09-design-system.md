# The design system

**You will learn:** how to build a pane from ready-made parts, what you can adjust, and which part to take for what. The chapter ends with every component, its picture and its code.

## Why bother?

You could draw every pane by hand. I'd give it a week before your second pane looks slightly different from the first, falls apart when it's narrow, and can't be read in a light theme.

The kit has been through all of that already. You tell it *what* something is, "a row that needs the user", and it knows what that looks like.

<!-- picture: small -->

Here's the code for that pane:

```tsx
on("ui.render", { component: "Pane", requestId: PANE }, async ($, e, next) => {
  if (e.surface === "terminal") return next(e);
  const look = lookOf("airy");
  const kit = createKit($.ui.resolve(e), look, paneWidth(e.props.bodyColumns));

  return kit.sheet([
    kit.tag("Now"),
    kit.row({ key: "a1", id: "A-1", name: "Fix the check", state: "broken", line: "One test fails", isOwn: true, onPress }),
    kit.section("Settings", kit.setting("sounds", "Sounds", isOn, onFlip)),
  ]);
});
```

The first few lines are the same in every pane. We skip the terminal, since it has no pictures. `lookOf` picks a set of colours. `paneWidth` turns the width, which comes in letters, into pixels. And `createKit` takes all that and gives you the components, cut to fit this pane.

After that you list what you want, inside one `kit.sheet`, which is the background.

## Use it in your own plugin

A plugin can only import files from its own folder, so the kit has to be copied into yours. One command makes a new plugin with the kit already in it:

```sh
npx github:Wmg20/groot-kit create my-plugin
claude --plugin-dir my-plugin
```

Type `/my-plugin` in VS Code or the desktop app, and you see a bot that follows Claude, a button and a setting. Open `hooks/register.tsx`, find the part that says "The pane", and change it into what you want. You need [Node.js](https://nodejs.org) and Git for the command.

Leave the files in `kit/` as they are. Then you can get a newer kit later, by running this in your plugin's folder:

```sh
npx github:Wmg20/groot-kit update
```

If you did change one of them, the command stops and names it, so nothing of yours gets lost.

Do you have a plugin already, such as the water counter? Copy the `kit/` and `sounds/` folders into it, and put the `LICENSE` file into `kit/`.

## How it's put together

<!-- picture: layers -->

Say you want all small text to be a bit bigger. You change one number in `tokens.ts`, and every label in every component follows. That's the point of the layers.

## Colours have jobs

You'll never write `#4db366` in a pane. You name the job, and the look you've chosen supplies the colour.

| Job | What it's for |
| --- | --- |
| `strong`, `text`, `mute` | Headings, normal text, side notes |
| `accent` | The bot, things that are switched on, and things that need the user |
| `bad` | Something's broken |
| `go` | Done, or ready |
| `hold` | Blocked |
| `fresh` | Running right now |
| `id` | The code of a thing, like T-1 |
| `line`, `ring` | Thin lines, and edges you can press |

Because of that, you can swap the look and nothing else has to change:

<!-- picture: looks -->

All text stands out from its background by at least 4.5 to 1. That's the [accepted minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) for small text, and a test measures it in each look.

One more rule: colour is never the only clue. Roughly one man in twelve has trouble telling red from green. So next to a red mark there's always a word, such as "Needs fixing".

## Six states

Every thing in a list is in one of these six:

<!-- picture: states -->

| State | Say it when |
| --- | --- |
| `needs` | Only the user can decide this |
| `broken` | Something failed |
| `ready` | The user can go and look |
| `running` | Somebody's working on it |
| `held` | It's stuck behind something else |
| `waiting` | Nobody has started yet |

You'll be tempted to add a seventh, "in review" for example. Try the `line` under the name first. `state: "waiting", line: "Sam is reviewing it"` says more than any new colour could.

## Show more or less

<!-- picture: views -->

```tsx
createKit(elements, look, width, {
  style: { view: "compact", density: "tight", motion: { pace: 0.7 } },
});
```

| Setting | What you can choose |
| --- | --- |
| `view` | `expanded`, `compact` or `minimal`, as in the picture |
| `density` | `airy`, `cosy` or `tight`: how much space is between things |
| `motion.pace` | 1 is normal, 2 takes twice as long |
| `motion.easing` | `smooth`, or `steps` for a jerky, old-computer feel |
| `motion.use` | Which effect plays when something enters, opens, changes and so on. `none` switches it off |

If the user doesn't want any motion, pass `isStill: true` next to `style`.

## Which one do I take?

| You want to | Take |
| --- | --- |
| Let the user start something | `button` |
| Let them pick one of two, three or four | `choice` |
| Let them pick one of many | `select` |
| Let them switch something on or off | `setting` |
| Let them type | `field`, or `search` to narrow down a list |
| Show a thing that has a state | `row`, inside a `section` |
| Show what's inside an open row | `part`, `step`, `checklist`, `tally` |
| Report a problem, or a success | `notice` |
| Say there's nothing here, or nothing yet | `blank`, `skeleton` |
| Show what happened, in order | `timeline` |
| Show numbers | `stats` for a few, `table` for many, `chart` over time, `meter` for a share |
| Show the facts about one thing | `pairs` |
| Show a request and how it went | `call` |
| Show code, or a change in it | `code`, `diff` |
| Divide up a pane | `tabs`, `pages` for long lists, `crumbs` for the way back |

## What makes it feel like Groot

Orange means "look here". Use it for one thing at a time. Once everything is orange, nobody knows where to look.

Only one row at a time is bold and open.

Everything is flat and square. We don't use shadows, gradients or round corners.

An error stays where it happened until it's dealt with. It says what went wrong, why, and what to do next. "The setting was not saved. The file is locked. Close it, then press the switch again." beats "Error 13".

Never say that all is well when you don't know that.

Don't hide things behind the mouse. Either show them, or let the user press something to open them.

And if something takes less than a second, don't show a spinner. It just flickers.

There are nineteen of these rules in [KIT.md](../KIT.md), and [WRITING.md](../WRITING.md) explains how to word things.

## Add your own component

Look for the component that's most like the one you want, in `kit/components.tsx`, and write yours next to it. Use sizes from `tokens.ts` and colours by their job. Add its name to the list that `createKit` returns, all the way at the bottom.

Then give it a sample in `preview/pieces.ts` and put its name into one of the groups there. That's how it gets onto the overview page and into this chapter. (If you forget the group, the page refuses to open and tells you which one is missing.)

Write a test that feeds it nothing at all, a very long word, and the narrowest pane. Run `bun preview/build.mjs` and look at it in a dark look and in Paper.

Watch the number of pictures while you're at it. Our table is *one* picture, no matter how many rows it has. If every cell were its own, a table of 60 rows would already break the limit.

## Every component

You can press all of these on the [design system page](../index.html). A few pieces only arrange other things, such as `sheet`, `card`, `line`, `indent` and `under`. Those are in [KIT.md](../KIT.md).

<!-- components -->

<!-- fold: Press and choose (6) -->

What the user can press.

**Button.** Starts something. Grows with its label.

<!-- picture: piece Button -->

```tsx
kit.button("start", "Start", onPress)
```

**Button, how it went.** A tick or a mark beside it, for a moment.

<!-- picture: piece Button, how it went -->

```tsx
kit.button(key, "Saved", onPress, { feedback: "done" })
```

**Choice.** One of several. The one in use has a tick and the accent edge.

<!-- picture: piece Choice -->

```tsx
kit.choice("volume", [[0.4, "Low"], [1, "Mid"]], volume, onChoose)
```

**Setting.** Bright while on, grey while off.

<!-- picture: piece Setting -->

```tsx
kit.setting("sounds", "The bot's sounds", isOn, onPress, choices)
```

**Arrow and refresh.** Icons that can be pressed, 24 by 24.

<!-- picture: piece Arrow and refresh -->

```tsx
kit.arrow("fold", isOpen, onPress)
kit.refresh("refresh", onPress)
```

**Menu.** More to do with a thing. It opens in place.

<!-- picture: piece Menu -->

```tsx
kit.menu("more", isOpen, onToggle, [{ key, label, onPress }])
```

<!-- /fold -->

<!-- fold: Lists (9) -->

What a pane is made of.

**Row, the user's own.** The prompt's sign, and the band in looks that have one.

<!-- picture: piece Row, the user's own -->

```tsx
kit.row({ key, id: "A-1", name, state: "needs",
  line, isOwn: true, corner: "today", isUrgent: true, onPress })
```

**Row, any other.** Four blocks fill up as it moves on.

<!-- picture: piece Row, any other -->

```tsx
kit.row({ key, id: "B-1", name, state: "running",
  line, progress: 2, onPress })
```

**Part and step.** What an open row adds.

<!-- picture: piece Part and step -->

```tsx
kit.part("Why", said)
kit.step("Done", true)
```

**Tally and checklist.** How many parts of a thing are done, and each of them. What is open says how it stands.

<!-- picture: piece Tally and checklist -->

```tsx
kit.tally(done, of, note)
kit.checklist([{ said, note, isDone, state }, …])
```

**Section.** A name, a count, and what it holds.

<!-- picture: piece Section -->

```tsx
kit.section("Waiting", rows, { count: 2 })
```

**Tag.** Marks what comes first in a pane.

<!-- picture: piece Tag -->

```tsx
kit.tag("Now")
```

**Strip.** The top of a pane at half the height of the card, on a raised plate: what goes on, what comes next, and the one number that counts.

<!-- picture: piece Strip -->

```tsx
kit.strip({ title, mood, head, line,
  count: { n: 3, label: "for you" } })
```

**Folded line, walking.** With `at`, the bot has the line under the words to itself and walks from end to end.

<!-- picture: piece Folded line, walking -->

```tsx
kit.folded("unfold", slides, mood, onUnfold,
  { at: Date.now() / 1000 })
```

**Folded line.** The whole pane, above the message box. It takes its slides in turn. With `track` the day lies under them, a block for each task, and the bot stands at the first that is not done.

<!-- picture: piece Folded line -->

```tsx
kit.folded("unfold", [{ id, name, line, state }, …], mood, onUnfold,
  { track: { done, running, broken, needs, waiting } })
```

<!-- /fold -->

<!-- fold: Messages (4) -->

What the user should know.

**Notice.** Stays until it is over. What happened, why, what to do.

<!-- picture: piece Notice -->

```tsx
kit.notice({ key, tone: "failed", problem, cause, fix,
  action: { label: "Try again", onPress }, onDismiss })
```

**Blank.** Where a list would be: empty, loading, failed or done.

<!-- picture: piece Blank -->

```tsx
kit.blank({ key, kind: "empty", title, hint,
  action: { label: "Check now", onPress }, hasBot })
```

**Say.** The bot speaks: an empty list, a first run, one question.

<!-- picture: piece Say -->

```tsx
kit.say("empty", said, mood, buttons)
```

**Timeline.** What happened, the newest first. One drawing.

<!-- picture: piece Timeline -->

```tsx
kit.timeline([{ at, said, ink, mark, isNew }, …])
```

<!-- /fold -->

<!-- fold: Progress (3) -->

How far something is.

**Meter.** How much is used or done, always with its figure.

<!-- picture: piece Meter -->

```tsx
kit.meter("Context used", 0.62)
kit.meter("Tests", 0.9, { said: "18 of 20", state: "running" })
```

**Skeleton and spinner.** Something is on its way.

<!-- picture: piece Skeleton and spinner -->

```tsx
kit.skeleton(2)
kit.refresh("refresh", onPress, isBusy)
```

**Splash.** The whole pane is on its way.

<!-- picture: piece Splash -->

```tsx
kit.splash("Groot", "Loading your board")
```

<!-- /fold -->

<!-- fold: Forms (3) -->

What the user types or picks. VS Code draws these in the colours of its theme, not of the look.

**Field.** Words from the user. Enter sends them. An error takes the place of the hint, and says what to do.

<!-- picture: piece Field -->

```tsx
kit.field({ key: "address", label: "Address to check", value,
  placeholder: "https://example.com", submitLabel: "Save",
  hint: "Press Enter to save it.", error, onSubmit })
kit.field({ key, label: "What happened", rows: 3, onSubmit })
```

**Search.** Narrows a list while the user types, and says how much is left. Type here.

<!-- picture: piece Search -->

```tsx
kit.search("find", "Find a city", text, onSearch,
  { found: found.length, of: all.length })
```

**Select.** One of many. Up to four stand better as a choice, where all can be seen.

<!-- picture: piece Select -->

```tsx
kit.select("look", "Look", [["airy", "Airy"], …], look, onChoose)
```

<!-- /fold -->

<!-- fold: Code and calls (3) -->

Code, what changed in it, and what was asked of a service or a tool.

**Call.** A request to a service, or a tool that was called. Press its method to open it.

<!-- picture: piece Call -->

```tsx
kit.call({ key, method: "GET", name: "/v1/status", state: "ok",
  status: "200", ms: 120, onPress, children })
```

**Code.** Coloured by its language in VS Code. It has no line numbers there, so say where it stands.

<!-- picture: piece Code -->

```tsx
kit.code("sample", source, { language: "ts", title: "check.ts",
  note: "from line 12", onCopy })
```

**Diff.** What changed in a file, as git writes it, with its count in words.

<!-- picture: piece Diff -->

```tsx
kit.diff("change", gitDiff, { title: "check.ts", onCopy })
```

<!-- /fold -->

<!-- fold: Data (4) -->

Facts and figures.

**Table.** To compare things. Figures stand at the right. In a narrow pane each row becomes a list.

<!-- picture: piece Table -->

```tsx
kit.table({
  columns: [{ label: "Service" }, { label: "State" },
    { label: "Time", isNumber: true }],
  rows: [["Website", { word: "Up", ink: "go", mark: "tick" }, "120 ms"]],
  empty: "No services yet" })
```

**Names and values.** The facts of one thing.

<!-- picture: piece Names and values -->

```tsx
kit.pairs([["Address", url], ["Checked", "2 min ago"]])
```

**Stats.** A few numbers that count, each with what it means.

<!-- picture: piece Stats -->

```tsx
kit.stats([{ label: "Answer time", value: "120 ms",
  note: { word: "Faster", ink: "go", mark: "tick" } }])
```

**Chart.** One figure over time. A gap is a time without a figure. It hears no mouse, so put a table beside it for exact figures.

<!-- picture: piece Chart -->

```tsx
kit.chart({ label: "Answer time", say: (ms) => `${ms} ms`,
  points: [{ at: "10:00", value: 140 }, { at: "11:00", value: null }],
  limit: { label: "Slow from", value: 250 } })
```

<!-- /fold -->

<!-- fold: Ways through (3) -->

From one part of a pane to another.

**Tabs.** The parts of a pane, one at a time. The one in use is bold and has a bar.

<!-- picture: piece Tabs -->

```tsx
kit.tabs("view", [["now", "Now", 3], ["all", "All"]], view, onChoose)
```

**Crumbs.** Where the user is, and the way back.

<!-- picture: piece Crumbs -->

```tsx
kit.crumbs("path", [["home", "Services"], ["web", "Website"]], onGo)
```

**Pages.** A long list in parts.

<!-- picture: piece Pages -->

```tsx
kit.pages("page", at, of, onGo)
```

<!-- /fold -->

<!-- /components -->
