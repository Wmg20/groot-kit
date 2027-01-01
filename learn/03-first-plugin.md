# Your first plugin

**You will learn:** to build a small plugin from an empty folder. It counts the glasses of water you drink, remembers them, and lets Claude ask how you're doing.

<!-- picture: water -->

Set aside about half an hour and type along. If you get stuck, the finished version is in [example/first-plugin](../example/first-plugin/).

## Step 1: the folder

Make a folder called `water-counter` with these three files in it:

```
water-counter/
  .claude-plugin/
    plugin.json        who am I?
  hooks/
    hooks.json         which code should be loaded?
    register.tsx       the code itself
```

Don't leave out the dot in `.claude-plugin`. On a Mac it makes the folder invisible in Finder, which is confusing the first time. Press Cmd, Shift and the full stop together to see it.

Put this into `plugin.json`. Only the name is required. Stick to small letters and hyphens, because the name becomes part of other names later.

<!-- file: .claude-plugin/plugin.json -->
```json
{
  "name": "water-counter",
  "version": "0.1.0",
  "description": "Counts the glasses of water you drank"
}
```

And this into `hooks.json`. It points to your code, starting from the folder that `hooks.json` is in.

<!-- file: hooks/hooks.json -->
```json
{ "modules": ["./register.tsx"] }
```

## Step 2: a command that answers

We'll start with something tiny: you type `/water`, and the plugin says hello. This goes into `register.tsx`:

<!-- look:
$.command.register :: Tells Claude Code that `/water` exists, as soon as a chat starts.
return { text :: What appears in the chat when you type `/water`. -->
<!-- sample: first-step -->
```tsx
import type { Register } from "claude-code";

export const register: Register = (on) => {
  on("session.start", async ($, e, next) => {
    await $.command.register({ name: "water", description: "Count the glasses of water you drank" });
    return next(e);
  });

  on("command.run", { command: "water" }, async () => {
    return { text: "Hello from my first plugin!" };
  });
};
```

There's a lot in those few lines, so let's go through them.

`register` is the function that Claude Code looks for. It calls it once, when it loads your plugin, and passes you `on`. With `on` you say what you'd like to hear about.

The first `on` says: when a chat starts, run this. We use the moment to tell Claude Code that a command called `/water` exists. Then comes `return next(e)`, which means "I'm done, let the others have a go". Other plugins are waiting for the same event, and if you forget this line they never hear of it. Chapter 4 has more about that.

The second `on` says: when somebody runs a command, and it's `water`, run this. The middle part, `{ command: "water" }`, is called a **matcher**. Without it you'd answer everybody else's commands too. What you return as `text` appears in the chat.

## Step 3: run it

In the terminal, go to the folder that `water-counter` is in, and type:

```sh
claude plugin validate water-counter
claude --plugin-dir water-counter
```

The first line checks the folder for mistakes without running anything. The second starts a chat that has your plugin in it. Nothing gets installed; close the chat and it's gone.

Now type `/water`. You should see "Hello from my first plugin!"

If you don't, look at what `validate` printed. It's usually a comma too many in one of the two small files. It also mentions that you have no author, licence or icon. You can ignore that until you want to publish.

## Step 4: a pane with a number

Saying hello is nice, but we wanted to count. At the top of the file, replace the import with this:

<!-- sample: water-top -->
```tsx
import { atom, read, update } from "claude-code";
import type { Register } from "claude-code";

const PANE = "water";
const glasses = atom({ plugin: "water-counter", key: "glasses" } as const, 0);
```

`PANE` is just a name, so that we can recognise our own pane later.

`glasses` is an **atom**. It holds one value, starting at 0. You may wonder why we don't simply write `let glasses = 0`. We could, but then nobody would notice when it changes, and the pane would go on showing the old number. An atom keeps track of who has read it, and has them drawn again when the value changes.

TypeScript wants to know what kind of value it is. Make a new file, `types/index.d.ts`:

<!-- file: types/index.d.ts -->
```ts
export type Glasses = number

declare module 'claude-code' {
  interface PluginState {
    'water-counter': { glasses: Glasses }
  }
}
```

Then add `"types": "./types/index.d.ts"` to `plugin.json`. From now on `validate` can tell you when you've misspelt `glasses` somewhere. (That file may only contain types, and it needs at least one `export type`. Otherwise `validate` turns it down.)

Next, the command should open a pane instead of saying hello:

<!-- sample: water-command -->
```tsx
on("command.run", { command: "water" }, async ($) => {
  const opened = await $.ui.open({ id: PANE, title: "Water" });
  return { text: opened.isPlaced ? "The water counter is open." : `It could not be shown here: ${opened.reason}` };
});
```

Opening a pane doesn't always work, because not every place can show one. `isPlaced` tells you whether it did, and `reason` tells you why not. Pass that on to the user. A command that does nothing and says nothing just looks broken.

And now the pane itself:

<!-- look:
await read( :: Gets the number. From now on, this pane is drawn again whenever it changes.
await update( :: Changes the number on the screen. The line below it saves the number for tomorrow.
key="more" :: A press calls `change` with one glass more. -->
<!-- sample: water-pane -->
```tsx
on("ui.render", { component: "Pane", requestId: PANE }, async ($, e) => {
  const { Box, Button, Text } = $.ui.resolve(e);
  const count = await read($, glasses);

  const change = async (to: number) => {
    await update($, glasses, () => to);
    await $.store.set("glasses", to);
  };

  return (
    <Box flexDirection="column" gap={1}>
      <Text bold>{count === 1 ? "1 glass" : `${count} glasses`}</Text>
      <Box gap={1}>
        <Button key="more" label="One more" onPress={() => change(count + 1)} />
        <Button key="again" label="Start again" onPress={() => change(0)} />
      </Box>
    </Box>
  );
});
```

Read it from the top. The hook says "I draw the pane called `water`, and only that one". `$.ui.resolve(e)` hands you the building blocks, because VS Code, the desktop app and the terminal each have their own. `read` gets the number. Then comes the drawing: some bold text, and a row with two buttons.

The `key` on each button is its name. Claude Code uses it to know which one was pressed, so two buttons in the same pane can't share one.

Run it again and press "One more". The button calls `change`, `change` updates the atom, and because the pane had read that atom, it gets drawn again with the new number. You never have to say "draw it again". It's the circle from chapter 2.

## Step 5: remember it

Close the chat, open it again, and you're back at 0. That's because state only lives as long as the chat.

For things that should last there's the **store**, a little drawer on your disk that belongs to your plugin. We're already putting the number in: that's the `$.store.set` line in `change`. What's missing is taking it out again at the start. Replace your `session.start` hook with this one:

<!-- look:
$.store.get :: Gets the number that was saved last time.
typeof saved :: Uses it only if it really is a number. The very first time there is none, so we begin at 0.
$.tool.register :: Gives Claude a tool. Its description tells Claude when to use it. -->
<!-- sample: water-start -->
```tsx
on("session.start", async ($, e, next) => {
  await $.command.register({ name: "water", description: "Count the glasses of water you drank" });
  const saved = await $.store.get("glasses");
  await update($, glasses, () => (typeof saved === "number" ? saved : 0));
  await $.tool.register({
    name: "glasses",
    description: "Says how many glasses of water the user has counted. Use it when they ask about their water.",
    inputSchema: { type: "object", properties: {} },
  });
  return next(e);
});
```

Look closely at `typeof saved === "number" ? saved : 0`. The first time, the drawer is empty. Some day it may hold something that an older version of your plugin left there. So we check that it really is a number, and if it isn't, we start at 0. It looks fussy, but this one habit will save you hours.

## Step 6: let Claude ask

You may have noticed something else in that last piece of code: `$.tool.register`. It gives Claude a tool. The description is written for Claude to read, and it's all Claude has to go on when it decides whether to use it.

When Claude does use it, we have to answer:

<!-- sample: water-tool -->
```tsx
on("tool.run", { tool: "mcp__water-counter__glasses" }, async ($) => {
  return { result: `The user has counted ${await read($, glasses)} glasses of water.` };
});
```

The long name comes from Claude Code. It glues together `mcp__`, your plugin's name, two underscores and the name of the tool.

Start the chat once more and ask, "How much water have I had today?" Claude works out by itself that your tool knows the answer, and uses it. The first time that happens is rather satisfying.

## Step 7: let a test do the clicking

So far you've tested everything by hand. A test does the same thing for you: it opens the pane, presses the button and checks the number. Copy [water.test.ts](../example/first-plugin/water.test.ts) into your folder and run:

```sh
claude plugin test water-counter
```

Chapter 14 explains how the test works.

## What you've built

About fifty lines, and you have a command, a pane, state, a store, a tool and a test. Groot has a lot more lines, but it's made of the same six things.

## Try it

1. Add a button "One less". What should happen when you're already at 0?
2. Show "Well done!" from the eighth glass on.
3. This one is harder: start from 0 each morning. You'll need to save the day next to the number. `$.clock.now()` gives you the time.

## When it doesn't work

| What you see | What it probably is |
| --- | --- |
| `/water` isn't known | The code didn't load. Run `claude plugin validate` |
| The pane is empty | The `id` you open and the `requestId` you draw aren't the same |
| The number doesn't change | It's in a plain variable and not in an atom, or an `await` is missing |
| The number is gone in the next chat | It never went into the store |
| Your change does nothing | The chat is still running the old code. Type `/reload-plugins` |

## Read more

- [Create a plugin](https://code.claude.com/docs/en/plugins/create) and [Create a mod](https://code.claude.com/docs/en/plugins/mods/create), the official tutorials
- [Every field of plugin.json](https://code.claude.com/docs/en/plugins/manifest-reference)
