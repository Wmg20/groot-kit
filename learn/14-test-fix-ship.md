# Test it, fix it, share it

**You will learn:** to write a test, to find out why something won't work, and to give your plugin to other people.

## Three commands you'll use a lot

<!-- sample: commands -->
```sh
claude plugin validate <folder>   # is it put together well?
claude plugin test <folder>       # runs every *.test.ts
claude --plugin-dir <folder>      # a chat with the plugin in it
```

And inside a chat, `/reload-plugins` picks up your latest changes.

## How a test works

Say you want to know whether the water counter copes with a broken store. You could go and break the store on your disk, start a chat, look, and repair it again. Or you write a test, where nothing is real and you decide what the store contains.

<!-- picture: testing -->

In a test there's no disk, no web and no screen. Whenever your plugin asks for something, the test answers. That way you can play through things that are hard to arrange in real life, like a network that's down or a date in 2030.

Here's the whole test for the water counter:

<!-- look:
const store :: A pretend store, with two glasses in it.
on("store.get" :: When the plugin reads the store, it gets ours.
$.ui.mount :: Draws the pane, without a screen.
ui.press :: Presses "One more".
toBe("3 glasses") :: Now it must say 3. If it does not, the test fails. -->
<!-- sample: water-test -->
```tsx
import { expect, test } from "claude-code/testing";

test("a press counts a glass, saves it, and Claude can ask for it", async ($, on) => {
  const store: Record<string, unknown> = { glasses: 2 };
  const commands: string[] = [];
  // Nothing real is beneath a test: we answer what the plugin asks for.
  on("store.get", (_, e) => ({ value: store[e.key] }) as never);
  on("store.set", (_, e) => { store[e.key] = e.value; return { value: undefined } as never; });
  on("command.register", (_, e) => { commands.push(e.name); return { value: { command: e.name } } as never; });
  on("tool.register", (_, e) => ({ value: { tool: `mcp__water-counter__${e.name}` } }) as never);
  on("session.start", (_, e) => ({ cwd: e.cwd }) as never);
  await $.session.start({ cwd: "/", surface: "vscode", isInteractive: true });

  const ui = await $.ui.mount({
    plugin: "water-counter", component: "Pane", requestId: "water", surface: "vscode",
    props: { title: "Water", isFocused: false, bodyColumns: 40, placement: "dock", scroll: { offset: 0, bodyRows: 20 }, view: {} },
  } as never);
  expect((await ui.find({ type: "Text", text: /glass/ }))?.text).toBe("2 glasses");

  await ui.press({ key: "more" });
  expect((await ui.find({ type: "Text", text: /glass/ }))?.text).toBe("3 glasses");
  expect(store.glasses).toBe(3);

  const told = await $.tool.run({ tool: "mcp__water-counter__glasses" } as never);
  expect(JSON.stringify(told)).toContain("3 glasses");
});
```

Let's take it in three parts.

The lines with `on(…)` set the stage. `on("store.get", …)` means: when the plugin asks the store for something, give it this. We start with 2 glasses. Every answer has the form `{ value: … }`. (The `as never` at the end of those lines only tells TypeScript not to fuss about our stand-in answers being shorter than the real ones.)

Then something happens. `$.ui.mount` opens the pane, and `ui.press` presses the button that has the key `more`.

Finally we look. `expect(…).toBe("3 glasses")` fails if the pane says anything else.

## What's worth testing?

Not everything. Test the things that would hurt.

Test bad data: an empty store, half a file, a name that's far too long.

Test every bug you fix, and do it in this order: write the test, watch it fail, then fix the bug. If you never saw it fail, you don't know whether it tests anything.

Test your promises. If you tell people "it never goes online before you open the pane", there should be a test that says so too.

Some of your code doesn't need Claude Code at all. In the status plugin, [check.ts](../example/check.ts) takes an answer and decides whether it's good or bad. That's the easiest sort of code to test, and it's also where most of the bugs are. So put that kind of thing in its own file.

And watch out for dates. A test that uses today's date works today. Set the clock yourself with `mock.clock`, and it will work next year too.

## When something doesn't work

Work your way from the outside in.

### Did it load?

`claude plugin validate my-plugin` tells you.

### Did a hook crash?

If you started the chat with `--plugin-dir`, there's a faint line in it that names the hook and the reason. With `claude --debug` everything goes into a log.

### Does my hook run at all?

Put this in it and see:

```ts
$.ui.toast("I'm here");
```

### Is the value what I think it is?

Have a look:

```ts
$.ui.toast(JSON.stringify(value));
```

### Still nothing?

Take out half of the code. If the problem's still there, it's in the half you kept. If it's gone, it's in the other half. Then do it again. It feels clumsy, but ten rounds of this will narrow a thousand lines down to one.

Here are the ones that catch everybody:

| What you see | Why |
| --- | --- |
| Nothing happens at all | The code didn't load. `validate` says why |
| "registered twice without a matcher" | You have two plain hooks for the same event. Merge them |
| The pane doesn't change | The value is in a variable and not in an atom |
| `[object Promise]` on the screen | You forgot an `await` |
| Everything's gone in the next chat | It was in the state and never went into the store |
| Something happens twice as often as it should | A clock gets started each time the pane opens |
| A button does nothing | Another one has the same `key` |
| The pane stops halfway down | It's over a limit, usually the 250 pictures |
| Claude never uses the skill | The description doesn't say when to |
| The skill can't be found | It's inside `.claude-plugin/`. Only `plugin.json` goes in there |

## Before you share it

Look at the pane once more when it's empty, loading, broken and narrow.

Search all your files for your own user name. You'd be surprised how often a path like `/Users/yourname/…` slips through. Do the same for keys.

Write a `README.md`. Say what the plugin does and how to start it. Be open about what it reads, and about anything it sends somewhere.

Raise the `version` in `plugin.json`, or nobody will get the update. In 1.4.2, the last number goes up when you fixed something, the middle one when you added something, and the first when something works differently from before.

## Share it

A **marketplace** sounds grand, but it's just a folder, usually on GitHub, with a list of plugins in `.claude-plugin/marketplace.json`. People add your marketplace once, and then install from it with `/plugin`. It can be private, for instance just for your team.

This kit is shared that way. Look at its own [marketplace.json](https://github.com/Wmg20/groot-kit/blob/main/.claude-plugin/marketplace.json): it's a dozen lines.

## Try it

Break the water counter. Take out the `typeof saved === "number"` check from chapter 3, and in the test let the store contain `"many"` instead of 2. What does the pane say now?

Put the check back, and keep that test.

## Read more

- [Test a mod](https://code.claude.com/docs/en/plugins/mods/test) and [Troubleshoot a mod](https://code.claude.com/docs/en/plugins/mods/troubleshoot)
- [Create a marketplace](https://code.claude.com/docs/en/plugin-marketplaces)
- [About version control](https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control), if you haven't used git before
