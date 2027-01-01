# How a plugin runs

**You will learn:** when your code gets called, what `$`, `e` and `next` are for, where to keep things, and what your code isn't allowed to do.

## From start to finish

<!-- picture: life -->

When a chat opens, Claude Code reads your `plugin.json` and `hooks.json`, and calls `register` once. At this point you only say what you want to hear about. Don't fetch or draw anything yet.

Then `session.start` arrives. This is the moment to read what you saved, register your commands and tools, and start any clocks.

After that you wait, and your hooks run as things happen.

When you change your code and type `/reload-plugins`, it starts over from the left. One thing to watch out for: the state survives a reload, but plain variables in your file don't. Imagine your pane said "Checking…" at the moment you reloaded. The state still says so, but nobody is checking any more, and it will say "Checking…" forever. So set things like that back to "no" in `session.start`.

## The three things every hook gets

```ts
on("turn.complete", async ($, e, next) => {
  $.ui.toast("Claude is done.");
  return next(e);
});
```

**`$` is everything you can do.** Your code is locked in a room, and `$` is the only door. Want a file? `$.fs`. The web? `$.http`. Something on the screen? `$.ui`.

This may feel strict, but it has a nice side effect: `claude plugin validate` can read your code and list everything it's able to do, before anyone runs it.

**`e` is what happened.** For a command it holds the words that were typed. For a tool it holds the tool's name and what Claude wants from it. You can read `e` but not change it.

**`next` passes the event on.** That one deserves a picture.

## What next does

Several plugins may be interested in the same event. Think of a staircase. The event starts at the top and goes down step by step, and on each step a plugin has a look at it. At the bottom is Claude Code, which does whatever it would have done anyway.

<!-- picture: next -->

On your step, you have four choices.

### Just watch

Pass it on as it is:

```ts
on("tool.run", async ($, e, next) => {
  return next(e);
});
```

### Wait for the result, then do something

Here we let the command run first, and then say how long it took:

```ts
on("tool.run", { tool: "Bash" }, async ($, e, next) => {
  const before = await $.clock.now();
  const result = await next(e);
  $.ui.toast(`That took ${(await $.clock.now()) - before} ms`);
  return result;
});
```

### Change it on the way down

Everyone below you sees the new version:

```ts
on("prompt.submit", async ($, e, next) => {
  return next({ ...e, text: `${e.text}\n\nPlease keep the answer short.` });
});
```

### Answer it yourself

If you don't call `next`, it goes no further. That's what you want for your own commands and tools, and for saying no:

```ts
on("tool.call", { tool: "Bash" }, async ($, e, next) => {
  if (e.command.includes("backups")) return { deny: "The backups folder is off limits." };
  return next(e);
});
```

If you only meant to watch and forget `next`, you've just stopped that event for everyone. When you're not sure, end with `return next(e)`.

## Hear only what you care about

The part in the middle, the matcher, can be a name, a list of names or a pattern:

```ts
on("tool.run", { tool: "Bash" }, …);                    // only Bash
on("tool.run", { tool: ["Bash", "Agent"] }, …);         // either of these
on("tool.run", { tool: /^(Read|Grep|Glob)$/ }, …);      // anything that fits
```

You may have one hook without a matcher for each event, and no more. If two parts of your plugin both need `session.start`, write one hook that calls both.

## Where should you keep things?

There are three places, and choosing the wrong one is behind a good share of beginners' bugs.

| Where | How long it lasts | Redraws the pane? | Good for |
| --- | --- | --- | --- |
| A plain variable | Until the next reload | No | Small notes to yourself, like when this turn began |
| The state (an `atom`) | Until the chat ends | **Yes** | Everything the pane shows |
| The store (`$.store`) | Until you delete it | No | What the user would hate to lose |

The water counter uses two of them together. At the start it copies the store into the state. When you press the button it changes the state first, so the screen reacts right away, and then saves to the store.

All your chats share one store, and it holds 4 MiB. Picture two chats open side by side, both counting water. You press "One more" in the first, then in the second, which still thinks you're at the old number. It saves, and one glass is lost. If that matters for your plugin, read the store again right before you write.

Here's how a slightly bigger plugin sets up its state. It's the one that checks whether a website is up, and you'll meet it again in the next chapters:

<!-- look:
const service :: What it knows: the address, and the last checks.
const view :: What you see of it: which tab is open, and whether a check is running. -->
<!-- sample: state -->
```tsx
const PANE = "status-example";
const TOOL = "mcp__groot-kit__check_status";
const EVERY = 5 * 60_000;

// What the pane shows. Whoever reads an atom while drawing is drawn again when it changes.
const service = atom({ plugin: "groot-kit", key: "service" } as const, FIRST);
const view = atom({ plugin: "groot-kit", key: "statusView" } as const, { isChecking: false, error: "", tab: "now" as "now" | "before", isOpen: false });
```

And this is how it starts:

<!-- look:
$.command.register :: The command that opens the pane.
$.store.get :: What was saved last time. If that fails, it starts without it.
isChecking: false :: Nothing is being checked yet, whatever the state said before a reload.
$.clock.every :: Checks again every five minutes, but only if the pane is in sight.
$.tool.register :: The tool that Claude can call. -->
<!-- sample: start -->
```tsx
// A plugin may hook "session.start" once, so the module that is loaded does that and calls this.
export async function startStatus($: EngineInterface): Promise<void> {
  await $.command.register({ name: "status-example", description: "Show whether a service is up: the example of the Groot kit" });
  const saved = serviceOf(await $.store.get("service").catch(() => undefined));
  await update($, service, () => saved);
  await update($, view, (was) => ({ ...was, isChecking: false }));
  // It asks again by itself, but only while somebody looks.
  $.clock.every(EVERY, async () => {
    if ((await $.ui.panes()).some((one) => one.id === PANE && one.isShown)) await check($);
  });
  await $.tool.register({
    name: "check_status",
    title: "Check the service",
    description: "Asks the service that the user set in the status pane whether it is up, and says what it answered. It takes no address: only the user sets one.",
    inputSchema: { type: "object", properties: {} },
  });
}
```

You'll recognise the steps: register the command, read the store, put it into the state, start a clock, register a tool.

## Clocks

`$.clock.after(1000, fn)` runs something once, a second from now. `$.clock.every(60_000, fn)` runs it every minute.

Start your clocks in `session.start`. If you start one each time the pane opens, then after opening it five times you have five clocks ticking, and you'll wonder why your service gets asked so often.

Use `$.clock.now()` rather than `Date.now()`. They give you the same number, but a test can set the first one to any time it likes.

## What you can't do

Your code doesn't run in Node or in a browser, so there's no `fs`, no `fetch`, no `window` and no `document`. Each has its counterpart on `$`.

You can split your code over several files, but they all have to be inside your plugin's folder. If two plugins need the same code, each gets its own copy. That's why the design system is a folder you copy and not a package you install.

And while a pane is being drawn, you can't change the state. Otherwise drawing would change the state, which would cause a drawing, which would change the state, and so on until your laptop fan starts.

## When your hook crashes

Claude Code skips it and carries on. For a pane, that's what you'd want: your bug doesn't get in the way of anybody's work.

For a hook that protects something, it's a problem. Say your hook refuses dangerous commands, and it crashes on one with a strange character in it. It gets skipped, and the command runs. So give a guard a plan B:

```ts
on("tool.call", { tool: "Bash" }, guard).catch(() => ({ deny: "The guard crashed, so nothing is run." }));
```

## Try it

Put the "That took … ms" hook from above into your water counter and ask Claude to run a command, such as listing the files in a folder. Then take out `return result` and try again. What changes?

## Read more

- [React to events with a mod](https://code.claude.com/docs/en/plugins/mods/events)
- [Hooks that are shell commands](https://code.claude.com/docs/en/hooks-guide), an older and simpler kind. If all you want is to run one command after each edit, you don't need a plugin
- Chapter 16 has the list of events
