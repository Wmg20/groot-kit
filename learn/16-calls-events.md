# All calls and events

This chapter is for looking things up. You'll find the calls and events you need most often, and a few recipes at the end.

It isn't the full list. That one is already on your computer, and it's always right for your version: after Claude Code has loaded your plugin from its folder once, look for `.claude-plugin/types/claude-code/index.d.ts` in there. It's huge, so don't read it. Search it for something like `http.fetch`, and you'll find a description and an example.

## Calls

### On the screen: `$.ui`

| Call | Does |
| --- | --- |
| `$.ui.open({ id, title })` | Opens a pane. Answers `{ isPlaced, reason }` |
| `$.ui.close(…)` | Closes it |
| `$.ui.panes()` | Which panes there are, and whether each is shown |
| `$.ui.resolve(e)` | The elements to draw with, in a `ui.render` hook |
| `$.ui.toast("Saved")` | A short message that goes away by itself |
| `$.ui.copy(text)` | Puts words into the clipboard |
| `$.ui.ask(…)` | Asks the user a question |

### To remember: state and `$.store`

| Call | Does |
| --- | --- |
| `atom({ plugin, key }, first)` | Makes a value of the state |
| `read($, one)`, `update($, one, (was) => …)` | Reads and changes it |
| `$.store.get(key)`, `$.store.set(key, value)` | Reads and writes what lasts |
| `$.store.keys()`, `$.store.delete(key)` | Lists and removes it |

### Time: `$.clock`

| Call | Does |
| --- | --- |
| `$.clock.now()` | The time now, in milliseconds |
| `$.clock.after(ms, fn)`, `$.clock.every(ms, fn)` | Once later, or again and again |
| `$.clock.sleep(ms)` | Waits, with `await` |

### This computer: `$.fs`, `$.process`

| Call | Does |
| --- | --- |
| `$.fs.read(path)`, `$.fs.write(path, text)` | Reads and writes a file |
| `$.fs.list(path)`, `$.fs.exists(path)`, `$.fs.stat(path)` | What is in a folder; whether it is there; its size and age |
| `$.process.run(["git", "log"])` | Runs a program and waits for its end |
| `$.process.spawn([…])` | Starts one and tells you what it says as it goes |

### Outside: `$.http`, `$.mcp`

| Call | Does |
| --- | --- |
| `$.http.fetch(url, options)` | Asks a web API. Answers `{ ok, status, text, headers }` |
| `$.http.stream(url, options)` | The same, for an answer that comes bit by bit |
| `$.mcp.connect(name)`, `$.mcp.call(server, tool, input)` | Uses a tool of another server |

### Claude and the chat

| Call | Does |
| --- | --- |
| `$.tool.register({ name, description, inputSchema })` | Gives Claude a tool |
| `$.command.register({ name, description })` | Makes a slash command |
| `$.prompt.fill(text)` | Writes into the message box. The user still sends it |
| `$.prompt.submit(text)` | Sends it at once. Use it only for what the user has pressed |
| `$.session.root()`, `$.session.info()` | The chat's folder, and facts about the chat |
| `$.session.messages()`, `$.session.usage()` | What was said, and how much of the room is used |
| `$.agent.list()`, `$.agent.spawn(…)` | Which agents there are; starts one |
| `$.model.complete(…)`, `$.model.classify(…)` | Asks Claude something apart from the chat. It costs like any question |
| `$.audio.play({ asset })`, `$.audio.speak(…)` | Plays a sound, or reads words aloud |
| `$.env.get(name)`, `$.settings.read(…)` | A setting of the computer, or of Claude Code |

## Events

| Event | Comes when | In `e` | You may answer |
| --- | --- | --- | --- |
| `session.start` | The chat opens, or the plugin is loaded again | `cwd`, `surface` | `next(e)` |
| `session.state` | The chat becomes busy, idle, or waits for the user | `status`; while it waits, `waitingFor` says for what | `next(e)` |
| `turn.start`, `turn.complete` | Claude begins, and is done | `agentId`, if it is an agent's turn; at the end `reason` | `next(e)` |
| `prompt.submit` | The user sends a message | `text` | `next({ ...e, text })` to change it |
| `tool.call` | A tool is about to be called | `tool`, and its inputs | `{ deny }` to refuse |
| `tool.run` | A tool runs, after it was allowed | The same | `{ result }` for your own tool |
| `command.run` | A slash command is typed | `command`, `args` | `{ text }` |
| `ui.render` | Something is drawn | `component`, `requestId`, `surface`, `props` | A tree of elements |

One trap: agents have turns too. If you ring a bell at `turn.complete`, and Claude sends out four agents, it rings five times. Check `e.agentId` first:

```ts
on("turn.complete", async ($, e, next) => {
  if (!e.agentId) $.ui.toast("Claude is done.");
  return next(e);
});
```

## Small recipes

**Offer the next step, without sending it.** The user can still change the words:

```ts
await $.prompt.fill("Please run the tests again.");
```

**Say how long ago something was:**

```ts
const minutes = Math.round(((await $.clock.now()) - savedAt) / 60_000);
const said = minutes < 1 ? "just now" : `${minutes} min ago`;
```

**Save a list, and keep only the last 20:**

```ts
const list = [...old, entry].slice(-20);
await $.store.set("history", list);
```

**Ask a few things at the same time,** so that you don't wait for one after the other:

```ts
const [info, files] = await Promise.all([$.session.info(), $.fs.list("docs")]);
```

## Read more

- [Mods reference](https://code.claude.com/docs/en/plugins/mods/reference) and [Use the mods API](https://code.claude.com/docs/en/plugins/mods/api)
