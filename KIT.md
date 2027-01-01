# The kit

Colours, fonts, sizes, components, motion and sound for Claude Code plugins that look and feel like Groot. It works offline.

- **See it in a browser:** open `index.html`. The overview shows Groot at work in the window of Claude Code, open and collapsed. Below it, drawings hold still until you press them or tick "Play the samples", and the code of each component is under it.
- **Know the limits:** read [VSCODE.md](VSCODE.md) before you design something new.
- **Learn to build one:** open `learn.html`, a guide in 17 chapters for somebody who has never built a plugin: the basics, a first plugin step by step, how it runs, drawing, data, MCP, web APIs, this kit, the bot, Groot's system design and its files, skills and agents, tests, VS Code extensions, and links to read more. Its text is in `learn/`. Its diagrams and its pictures of panes are in `preview/pictures.ts`, drawn by the kit when the page is built; a chapter names one with `<!-- picture: name -->`. Code is coloured by `preview/colour.ts`; before a piece of code, `<!-- file: path -->` names its file, and `<!-- look: … -->` has one line for each numbered note: `part of the code :: what it does`, in the order of the code.
- **Find the words:** [WRITING.md](WRITING.md) has the bot's voice, and how to say that something failed.
- **See it in VS Code:** start Claude Code with `--plugin-dir <this folder>`, then type `/groot-kit`. This is the real thing; the browser page is a close copy. `/status-example` is a small plugin made with the kit.

## Start a plugin with it

```sh
npx github:Wmg20/groot-kit create my-plugin
```

This makes a small working plugin with the kit in it. Change what it draws in `hooks/register.tsx`. `update`, run in the plugin's folder, brings a newer kit: it replaces only files in `kit/` and `sounds/`, and stops if you changed one of them. With `--force` it goes on, and keeps yours as `<file>.old`. The command is in `cli/`, and the plugin it makes is in `cli/template/`.

For a plugin that you have already, copy `kit/` (without `demo.tsx`) and `sounds/` into it, and `LICENSE` into `kit/`.

The types of Claude Code are not in here. It writes them to `.claude-plugin/types` the first time it loads the folder with `--plugin-dir`; until then your editor shows errors.

```tsx
const look = lookOf("airy");
const kit = createKit($.ui.resolve(e), look, paneWidth(e.props.bodyColumns));

return kit.sheet([
  kit.tag("Now"),
  kit.row({ key: "a1", id: "A-1", name: "Fix the check", state: "broken", line: "One test fails", isOwn: true, onPress }),
  kit.section("Settings", kit.setting("sounds", "Sounds", isOn, onFlip)),
]);
```

The kit draws on every surface but the terminal, which has no `Svg`: answer `next(e)` there.

## Tie the bot to the agent

`ACTIVITY` names a mood for each thing an agent does: `idle`, `thinking`, `tool`, `background`, `permission`, `failed`, `finished`.

```tsx
on("turn.start", async ($, e, next) => {
  await update($, mood, () => ACTIVITY.thinking);
  return next(e);
});
```

For a voice instead of the shared clips: `speak($, { shape }, { mood }, volume)`, and `speak($, { shape, child: id }, { task }, volume)` for a child. Pick one of the two for a plugin, not both.

Before a sound, ask your own switch: `if (isSoundOn) play($, mood, volume)`. `play` levels the clip, and drops it for 1.5 seconds after one that is as strong or stronger. A press after a press always clicks, and `isAsked` plays it whatever came before. A new sound stops the one before it. For a user who wants no motion: `createKit(elements, look, width, { isStill: true })`. When nothing has happened for `SETTLES` (20 seconds) and Claude is not at work, pass `isResting: true`: the bot holds its pose until the next news, and the folded line goes on.

`session.state` says when Claude waits on the user, and for what. Show `ACTIVITY.permission` then, before any other mood: a bot that walks while nothing goes on is not telling the truth.

## Show more or less, and move

`createKit(elements, look, width, { style })` takes any part of a `Style`; the rest stays as in `kit/style.ts`.

```tsx
const kit = createKit(elements, look, width, {
  style: { view: "compact", density: "tight", motion: { pace: 0.7, easing: "steps", use: { enter: "rise", badge: "none" } } },
});
```

| Setting | Choices |
| --- | --- |
| `view` | `expanded`, `compact` (one line under a name), `minimal` (one line in all). A row can have its own |
| `density` | `airy`, `cosy`, `tight` |
| `motion.pace` | 1 is normal, 2 takes twice as long |
| `motion.easing` | `smooth`, or `steps`, in whole jumps |
| `motion.use` | One effect, or `none`, for each moment: `enter`, `open`, `change`, `status`, `badge`, `attention`, `load`. `NO_EFFECTS` switches all off |

- **A section folds:** give it `onFold`, `isFolded`, `news` and `summary`. Folded, it still tells its count and what is new.
- **A row that changed:** `change: "new" | "updated" | "comment" | "moved"`, and `was` for how far it had been. Take it away once the user has seen it.
- **What opens:** draw it in `kit.reveal(() => ...)`, and its parts come in one after the other.
- **A new idea** goes into `kit/lab.ts` as a style of its own. Compare it in `index.html` or `/groot-kit`; the kit never reads that file.

An effect plays when its drawing first shows or changes, and once more if the pane is opened again.

## Choose the bot

`createKit(..., { shape: "lamp" })` draws one of `SHAPES`: `prompt`, `classic`, `lamp`, `visor`, `eye`, `hover`, `sprout`, `outline`, `dog`. All of them have every mood, the knock and the flag. Read a saved name with `shapeOf`.

## The line above the message box

`kit.folded(..., { at: Date.now() / 1000 })` gives the bot a line of its own under the words, where it walks from end to end and stops on its way: it checks a phone or a tablet, peeks over the edge, waves, or sits down. While Claude works it does not sit or peek. For news, an alarm or sleep it stands where it is, so keep the time you pass while it stands. Without `at` it stands before the words, on one low line.
- **The family** (`kit.family`, `kit.foldedFamily`) shows a child for each agent at work, in the shape of the bot that is chosen: the dog has puppies. What a child does is its step. The parent checks, guides, explains or plays, as fits the child, and stands by who needs the user. Six at most, or eight by turns in One at a time; one that needs the user is never left out. Pass `onAsk` and each can be pressed: it stops, jumps, and `kit.answer` says in a bubble what it does, waits for or needs. The parent answers for them all. With `"auto"` the head picks its style: one at a time when one needs the user, with words up to three, a list from four. `lineFor(kids, "auto", kit.room)` does the same for the folded line: by name when one is alone or needs the user, the garden for a few, a count once they do not fit. With nobody at work `kit.home("house" | "yard", mood)` shows the bot there alone; put `kit.strip({ ..., isWordsOnly: true })` under it.

- **The tasks come first.** The panel says what needs the user, what runs and what waits. Everything else stands under that, folded, still, and in one line until it is asked for.
- **Every header stands on one plate** (`kit.strip`, `kit.family`, `kit.home`): raised, with cut corners, a light top and a dark foot, and a floor under the bot. A headline on it (`SIZE.head`) is the largest line of words in the panel. The plate never moves, and nothing else in the panel has one.
- **With nothing to do the bot sleeps where it stands**, and keeps still. No furniture and no play for it: rest is quiet.
- **The team** (`kit.team`) shows the agents that can be asked, also while none works. Each has a character, in `CAST` of `team.ts`: what it wears and holds says who it is, and how it moves says how it stands with it. At rest, just asked, at work, needing the user, just finished: five cases, each its own move. They share one workshop, `workshop`: a lamp over each place is dark at rest and takes the colour of its case, so that a glance is enough. Each is pressed where it stands, and one line under them says what matters most. An end shows that it has finished, never that it went well.
- **A link in words** (`kit.link`) is drawn in the kit's own letters, with a small mark in the accent: on (›) for what goes on in the panel or the chat, out (↗) for what opens elsewhere. VS Code paints its own links in the colours of its theme, so those are only for codes that lead to a page (`kit.linked`).
- **The team's plays** (`plays.ts`): when something happens they say a line, walk over to each other and hand things on. `playFor(name, who, team, other)` picks the next lines, and `kit.team(…, { play, at })` gives the play once. Groot himself comes in with coffee to give orders and look in, and with a foam hammer when a run fails; in Full comedy, while nothing happens, they play chess, nap, or chase the bug. Three rules: a line never says how good a result is; while something needs the user no play is given, and all look at who needs them; nothing is shown where motion is off. The lines are written in the kit and use no model.

`kit.folded(..., { track: { done, running, broken, needs, waiting } })` puts a block for each task under the words. The bot stands at the first that is not done, so its place says how far the day is. In the moods of `WALKS` it walks a little to both sides of that place; pass `at: Date.now() / 1000`, so that a new drawing goes on where the last one was. It is at its place every `WALK.period` seconds: let it rest then, and it does not jump. The figure, "3 of 10", stands in the corner.

## Forms, calls and data

```tsx
kit.field({ key: "address", label: "Address to check", value, hint: "Press Enter to save it.", error, onSubmit });
kit.call({ key: "check", method: "GET", name: "/v1/status", state: "ok", status: "200", ms: 120, onPress });
kit.table({ columns: [{ label: "Service" }, { label: "Time", isNumber: true }], rows: [["Website", "120 ms"]] });
kit.tabs("view", [["now", "Now", 3], ["all", "All"]], view, onChoose);
```

- **A field keeps its own words.** Give `value` what you saved, not what is being typed; only `search` hands back each letter. An `error` takes the place of the `hint`.
- **A call is one of four:** `waiting`, `running`, `ok`, `failed`. `status` says what came back.
- **A table, a list of pairs, tiles and a chart are one picture each,** however long. In a narrow pane a table becomes a list.
- **A chart shows one figure.** Its scale begins at nought, `null` leaves a gap, and for exact figures a `table` stands beside it.
- **Two to four choices:** `choice`. More: `select`. Parts of a pane: `tabs`.

## Leave the flag up

`done` and `cheer` raise the bot's flag. Pass `createKit(..., { hasFlag: true })` after that, until the user has pressed something in your pane: then a finish that nobody saw is still told.

## What is in it

| File | Holds |
| --- | --- |
| `kit/looks.ts` | Twelve looks. Each is a full set of the same colour roles. Paper is for a light editor: VS Code colours the links itself |
| `kit/tokens.ts` | Fonts, text sizes, space, fixed sizes, pane width |
| `kit/draw.ts` | Text, line breaks, icons and marks as SVG |
| `kit/motion.ts` | The 17 moods, their moves, how long a moment lasts, and `ACTIVITY` |
| `kit/bot.ts` | The bot in nine versions. The usual one is a little terminal, whose face is the prompt: `>_` at ease, `>?` when it needs the user, `>!` when something broke |
| `kit/sounds.ts` | A clip for each mood but `think` and `knock`, its tier and level, volume, and the cool-down |
| `kit/family.ts` | The bot with its children: every head and folded line, who stands where, and `headFor` for `"auto"` |
| `kit/children.ts` | A child, its steps and what it holds for each. `family.ts` needs it |
| `kit/voices.ts` | A voice for each version of the bot and for its children, made when it is needed: no files |
| `kit/components.tsx` | `createKit` and its components |
| `kit/data.ts` | The drawings of `table`, `pairs`, `stats` and `chart`: one picture each |
| `kit/style.ts` | How much is shown, how close, and every effect |
| `kit/demo.tsx` | The sample pane, for the page and for a new plugin; not needed in yours |
| `kit/index.ts` | What the kit gives out |
| `kit/lab.ts` | Styles to try, apart from the kit |
| `kit/limits.ts` | What VS Code allows a pane, and `weigh` to test a tree against it |

Components: `sheet`, `card`, `strip`, `family`, `team`, `home`, `foldedFamily`, `answer`, `folded`, `headline`, `tag`, `heading`, `section`, `row`, `part`, `step`, `stepMark`, `tally`, `checklist`, `link`, `linked`, `close`, `indent`, `setting`, `choice`, `under`, `button`, `toggle`, `arrow`, `refresh`, `icon`, `mascot`, `say`, `notice`, `blank`, `skeleton`, `splash`, `spinner`, `timeline`, `menu`, `list`, `reveal`, `meter`, `words`, `hair`, `line`, `field`, `search`, `select`, `code`, `diff`, `call`, `table`, `pairs`, `stats`, `chart`, `tabs`, `crumbs`, `pages`.

## Rules

1. **Name a role, never a hex.** Then every look works.
2. **One accent.** Orange is for the bot, what is on, and what needs the user. What is broken has a red that lies well apart from it; a test holds them apart in every look.
3. **One focus.** At most one row is bold and in full.
4. **Colour never speaks alone.** A state has its word beside it, and what asks for a decision has a shape too.
5. **Flat and square.** No shadows, gradients or round corners. Icons are whole pixels.
6. **The bot glides; content follows the plugin's style.** The bot eases from pose to pose, every loop ends where it began, and a foot on the ground does not slide. Content is smooth unless `motion.easing` says `steps`, as in Groot's Pixel style; a few effects that call for the eye, marked `isHard`, always jump. Put a bot's move through `moving()` and any other through `animate()`, so that both stop for who asks for less motion.
7. **Sound is news.** Give the user a switch, and ask it before you call `play`.
8. **Silence is a choice.** What comes with every turn has no sound, and never two at once.
9. **Crouch before a jump.** A move with weight starts the other way, hangs at the top and gives way as it lands.
10. **A still bot still speaks.** Every pose reads without its motion. It moves for news and for work, then rests; and the user can switch its motion off.
11. **Every `key` is the pane's only one of that name.** It is what a press finds.
12. **Move without drawing again.** Motion is CSS inside a drawing, and its first frame reads on its own.
13. **Stay within half of VS Code's limits on a normal day,** and within all of them on the longest one. Fold long lists: pictures run out first.
14. **An error stays.** Use a `notice` where it happened, with what happened, why and what to do.
15. **Never claim that all is well when you do not know.** Use a `blank`.
16. **An effect tells something.** It is short, it ends, and what it says is there in words too. Only `load` goes on.
17. **Nothing hides behind a pointer.** VS Code has no hover for us: show it, or open it with a press.
18. **The bot shows the state, not feelings.** It never asks for care or attention, and it says what it does only while that is so.
19. **Do not flicker.** What takes less than a second is not shown.

## Add to it

- **A colour look:** one line at the end of `LOOKS`. Groot offers it under Customise, Look, at once. Every word needs a contrast of 4.5 on the sheet and on the band; a test checks it.
- **An icon:** rows of `#` and `.` in `ICONS`.
- **A mood:** its name in `JOYS` (weakest first) or `STANDING`, then its move, its marks in `bot.ts` and its clip (`bun preview/clips.mjs` makes them all). Types point out what is missing.

After a change, run `bun preview/build.mjs` to build `index.html` and `learn.html` again and to put the examples' code into the chapters in `learn/` (`tsc -p preview/tsconfig.check.json` checks its types), and `claude plugin test .` for the tests.

## Known limits

- VS Code's own: [VSCODE.md](VSCODE.md).
- Links keep VS Code's own colour, so their contrast is not ours to promise.

Where the ideas come from: [REFERENCES.md](REFERENCES.md).
