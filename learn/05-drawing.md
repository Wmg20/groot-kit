# Draw a pane

**You will learn:** how to build a pane out of boxes, how buttons and fields work, and how to draw a pane that still makes sense when things go wrong.

## Describe it, don't paint it

You never say "make this text red" or "move that button". You describe what the whole pane looks like for the state you have right now, and Claude Code works out what's different from last time.

That makes life easier than it sounds. You only ever answer one question: given this state, what should be on the screen?

## Boxes in boxes

There's one way to arrange things, and it's `Box`. A box puts its contents in a row or in a column. You get any layout you like by putting boxes into boxes.

```tsx
<Box flexDirection="column" gap={1} padding={1}>
  <Text bold>Title</Text>
  <Box gap={1} justifyContent="space-between">
    <Text>left</Text>
    <Text>right</Text>
  </Box>
</Box>
```

<!-- picture: boxes -->

`flexDirection="column"` stacks things on top of each other. Leave it out and they stand side by side. `gap` is the space between them and `padding` the space around them. `justifyContent="space-between"` pushes the first thing to the left edge and the last to the right.

The numbers count letters and lines, not pixels. `gap={1}` in a column is one line of space. This comes from the terminal, where there's nothing smaller than a letter.

## What you can put in a box

| Element | What it is | VS Code | Desktop | Mobile | Terminal |
| --- | --- | --- | --- | --- | --- |
| `Box` | Holds other things | Yes | Yes | Yes | Yes |
| `Text` | Words | Yes | Yes | Yes | Yes |
| `Button` | Something to press | Yes | Yes | Yes | Yes |
| `Link` | Opens an address | Yes | Yes | Yes | Yes |
| `Markdown`, `Code` | Formatted text, and code in colour | Yes | Yes | Yes | Yes |
| `Input`, `Select` | A field to type in, a list to pick from | Yes | Yes | In newer apps | Yes |
| `Svg` | A picture | Yes | Yes | Yes | **No** |
| `Client` | Code that runs inside the pane | **No** | Yes | No | Yes |

Get them from `$.ui.resolve(e)` each time. If you need to know where you're being drawn, `e.surface` says `"vscode"`, `"desktop"`, `"terminal"` or `"mobile"`.

## Pictures

An `Svg` is a picture written down as text. This one says "a green square, 40 by 40":

```tsx
<Svg
  width={40}
  alt="A green square"
  source={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
    <rect width="40" height="40" fill="#4db366"/>
  </svg>`}
/>
```

Groot's bot is made exactly like this, from a few dozen little rectangles. Nearly everything you see in Groot's panel is a picture, which is how it can have its own font and colours.

`alt` says in words what the picture shows, for people who use a screen reader. And a picture can't be pressed. If you want that, it needs a button or a link.

## Buttons

```tsx
<Button key="save" label="Save" onPress={async () => { await save(); }} />
```

`onPress` is an ordinary function, so you can do anything in it.

When you draw a list, every row needs its own key. Build it from something that's unique to the row:

```tsx
{tasks.map((task) => (
  <Button key={`open-${task.id}`} label={task.title} onPress={() => open(task.id)} />
))}
```

If you give them all `key="open"`, pressing one of them may do nothing at all, and you'll spend a while finding out why.

When a press starts something slow, show it. Set `isChecking` to true, do the work, then set it back, also when the work fails.

## Fields

An `Input` calls `onSubmit` when the user presses Enter, and `onInput` after every letter.

```tsx
<Input key="city" label="City" value={city} onSubmit={(typed) => setCity(typed.trim())} />
```

People will type anything into a field: nothing, a space, a whole paragraph. Check what you get before you use it, and if it's wrong, say so right next to the field.

## Draw all five cases

Most people draw the pane they have in their head, the one where everything went fine. But a pane that shows data has at least five faces:

<!-- picture: cases -->

Before you write any code, jot down what each of them should say. It takes five minutes, and it's the difference between a demo and something people can rely on.

While you're at it, try the full one with 200 rows, and with a name that's 80 letters long. Something always breaks.

## A complete pane

This is the pane of the status plugin:

<!-- picture: status -->

And this is all the code that draws it. It uses the Groot kit (everything that starts with `kit.`), which chapter 9 explains. Start reading at the bottom, at `return kit.sheet`, where you can see the overall shape: a line with a title and a refresh button, two tabs, and then one of two views.

<!-- look:
const now = () :: The first tab: the last check, a chart and the address field.
const before = () :: The second tab: a table of the earlier checks.
return kit.sheet( :: The pane itself starts here. Read this part first.
kit.line( :: The top line: a title and a refresh button.
kit.tabs( :: The two tabs.
now() : before() :: Draws the tab that is open. -->
<!-- sample: pane -->
```tsx
on("ui.render", { component: "Pane", requestId: PANE }, async ($, e, next) => {
  // The kit draws with Svg, which the terminal does not have.
  if (e.surface === "terminal") return next(e);
  const isInline = e.props.placement === "inline";
  const kit = createKit($.ui.resolve(e), lookOf("airy"), paneWidth(e.props.bodyColumns, isInline));
  const { address, checks } = await read($, service);
  const { isChecking, error, tab, isOpen } = await read($, view);
  const last = checks.at(-1);
  const show = (change: Partial<{ error: string; tab: "now" | "before"; isOpen: boolean }>) => update($, view, (was) => ({ ...was, ...change }));
  const { host, pathname } = new URL(address);

  const now = () => [
    kit.call({
      key: "last", method: "GET", name: host + pathname,
      state: isChecking ? "running" : !last ? "waiting" : last.state === "failed" ? "failed" : "ok",
      ...(last && !isChecking ? { status: last.said, ms: last.ms } : {}),
      onPress: () => show({ isOpen: !isOpen }),
      children: isOpen && last ? kit.reveal(() => kit.pairs([["State", WORDS[last.state]], ["It says", last.said], ["Checked", timeOf(last.at)]])) : null,
    }),
    kit.chart({ label: "Answer time", say: (ms) => `${Math.round(ms)} ms`, points: checks.map((one) => ({ at: timeOf(one.at), value: one.state === "failed" ? null : one.ms })) }),
    kit.field({
      key: "address", label: "Address to check", value: address, error, hint: "Press Enter to save it.", submitLabel: "Save",
      onSubmit: async (typed) => {
        const wrong = wrongWith(typed);
        if (wrong) return show({ error: wrong });
        await update($, service, () => ({ address: typed.trim(), checks: [] }));
        await show({ error: "" });
        await check($);
      },
    }),
  ];
  const before = () =>
    kit.table({
      columns: [{ label: "Time" }, { label: "State" }, { label: "Took", isNumber: true }],
      rows: checks.toReversed().map((one) => [timeOf(one.at), WORDS[one.state], `${one.ms} ms`]),
      empty: "No checks yet",
    });

  return kit.sheet(
    [
      kit.line([kit.tag("Service status"), kit.refresh("check", () => check($), isChecking)]),
      kit.tabs("tab", [["now", "Now"], ["before", "Before", checks.length]] as const, tab, (to) => show({ tab: to })),
      tab === "now" ? now() : before(),
    ],
    isInline,
  );
});
```

To play with it, run `claude --plugin-dir groot-kit` and type `/status-example`.

## Limits

VS Code protects itself against plugins that draw too much. You'll run into one limit long before the others: **250 pictures in one pane**. A row in Groot takes about three, so a list of a hundred tasks is already too many. When you go over, the pane gets cut off.

After that come ten redraws a second and 262,144 characters for everything together. [VSCODE.md](../VSCODE.md) has the full list, along with what simply isn't there: no tooltips, no pop-up windows, and nothing dependable when the mouse passes over something.

## The line above the message box

There's a second place you can draw, called `AbovePrompt`. It's meant for one line that's always in sight. When you close Groot's panel, the little walking bot you still see lives there.

```tsx
on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
  const { Text } = $.ui.resolve(e);
  return <Text>{`${await read($, glasses)} glasses so far`}</Text>;
});
```

## Try it

Give the water counter a picture: a row of eight squares, as many of them blue as you've had glasses. Draw it as one `Svg` with eight `<rect>` in it, not as eight pictures.

Why one? Work out how far 250 pictures would get you if every task in a list had eight.

## Read more

- [Draw in the interface with a mod](https://code.claude.com/docs/en/plugins/mods/interface), and the [gallery](https://code.claude.com/docs/en/plugins/mods/gallery) of things you can draw
- [SVG from scratch](https://developer.mozilla.org/en-US/docs/Web/SVG/Tutorials/SVG_from_scratch). The first few pages are enough
- [CSS animations](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_animations/Using_CSS_animations)
- [JSX in TypeScript](https://www.typescriptlang.org/docs/handbook/jsx.html)
