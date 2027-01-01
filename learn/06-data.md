# Where data comes from

**You will learn:** the five places a plugin can get its data, how to pick one, and what to do when the data doesn't come.

## Keep fetching away from drawing

It's tempting to fetch the data right where you draw it. Don't. A pane may be drawn many times a minute, and you'd be asking the service every time.

Do it in two halves instead. One function fetches and puts the result into the state. The pane only ever looks at the state.

<!-- picture: fetching -->

This also makes bugs easier to find. If the number in the state is right and the screen is wrong, the bug is in the drawing. If the state is wrong, it's in the fetching.

## The five places

| Where | How | For example |
| --- | --- | --- |
| The chat | Events, `$.session` | Is Claude working right now? |
| Files | `$.fs.read` | What does `package.json` say? |
| A program | `$.process.run` | How many files has git seen change? |
| The web | `$.http.fetch` | Is the website up? |
| An MCP server | `$.mcp.call` | What's in my calendar? |

Go for the nearest one. If the chat can tell you, you don't need a file. If it's in a file, you don't need the web. Every step further out is slower and can fail in more ways.

### The chat

You don't have to ask for this one. Claude Code tells you. Groot's bot starts walking because `turn.start` arrived, and it knocks because `session.state` said that Claude is waiting for you.

```ts
on("turn.start", async ($, e, next) => {
  await update($, busy, () => true);
  return next(e);
});
```

### Files

```ts
const text = await $.fs.read("package.json");
const { version } = JSON.parse(text);
```

A path like this one starts from the folder the chat was opened in. If the file isn't there you get an error, so put it in a `try`, or ask `$.fs.exists` first.

### A program

Anything you can run in a terminal, your plugin can run too:

```ts
const { stdout, exitCode } = await $.process.run(["git", "status", "--short"]);
const changed = stdout.split("\n").filter(Boolean).length;
```

The command is a list of words, not one long string, and that's on purpose. Imagine a file named `a; rm -rf b`. In one long string the terminal would read that as two commands, and the second one deletes things. In a list it's just a file with a silly name.

`exitCode` is 0 when it went well. In a folder without git it's something else, so look at it before you believe `changed`.

### The web and MCP

These get a chapter each, 7 and 8.

## A detour that can pay off

Say your pane should tell you when something new comes in: a comment, a message, a failed build. Here's one way to do it:

<!-- picture: news -->

Why does a script fetch the news and write it to a file, when the plugin could ask the service itself?

Because then the plugin never gets to see the password. You can also run the script by hand in a terminal when something's odd, without opening the pane at all. And if the service is down, the last file is still lying there, so the pane can show that and say how old it is.

## Don't believe what comes in

Sooner or later you'll get half a file, or a web page that says "Please log in" where you expected data. TypeScript won't warn you. Its notes describe what you hope to get, and it never sees what really arrives.

So look at it first:

```ts
const found: unknown = JSON.parse(text);
if (!Array.isArray(found)) return { state: "failed" };
```

`unknown` is an honest label. It says "I have no idea what this is yet", and then TypeScript makes you check before you touch it.

## Be honest about it

Suppose Groot can't read your task list and shows an empty one. You think: lovely, all done. That's the worst thing a pane can do to you, worse than an error message.

A few habits keep you out of trouble.

Keep "there's nothing", "I haven't looked yet" and "I couldn't look" apart. They need three different texts on the screen:

```ts
if (state === "loading") return kit.skeleton(2);
if (state === "failed") return kit.notice({ key: "n", tone: "failed", problem: "The tasks could not be read." });
if (tasks.length === 0) return kit.blank({ key: "b", kind: "empty", title: "No tasks yet." });
```

If what you show is old, say how old.

Only ask when somebody's looking. The status plugin has a clock that ticks every five minutes, and the first thing it does is check whether its pane is open.

And after every `await`, remember that the world may have moved on. You ask about Berlin. While you wait, the user switches to Paris. Then the answer for Berlin arrives, and if you're not careful, Berlin's weather appears under Paris:

```ts
const asked = city;
const weather = await ask(asked);
if ((await read($, view)).city !== asked) return;  // too late, nobody wants it now
```

## Try it

Show in your pane how many files have changed in the project, using `git status --short` as above. Then open a chat in a folder that has no git. Does your pane say so, or does it claim that 0 files have changed?

## Read more

- [Use the mods API](https://code.claude.com/docs/en/plugins/mods/api)
- Chapter 16 lists the calls on `$`
