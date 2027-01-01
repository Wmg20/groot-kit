# The basics

**You will learn:** what happens when you send a message, where a plugin fits in, which kind you need, and enough TypeScript to read the examples.

## What happens when you send a message

Claude Code is a program on your computer. Claude itself runs somewhere else. So when you type "Why does the export fail?", Claude Code sends your words over, and Claude answers.

But Claude can't see your files from there. If it needs one, it asks: "please read export.ts". Claude Code reads the file and sends it across, and Claude carries on. That can go back and forth many times before you get your answer.

<!-- picture: turn -->

Two words to remember from this. Something that Claude can ask for, like reading a file, is a **tool**. And everything from your message to the final answer is one **turn**.

A plugin sits in the middle, inside Claude Code. It sees every one of those arrows, so it can react to them, change them, or show you what's going on.

## What a plugin is

A plugin is a folder. Claude Code looks inside when a chat starts. There are five kinds of things you can put in, and most plugins only need one or two.

| Part | What it is | You want it when | In Groot |
| --- | --- | --- | --- |
| **Skill** | A page of instructions that Claude reads when it fits | You keep explaining the same thing | The Planner |
| **Agent** | A second Claude with its own job | Some work should happen apart from your chat | Builder, tester, reviewer, researcher |
| **Hooks module** | Your own code, which can also draw | It has to happen every time, or you want to see it | The panel, the bot, the sounds |
| **Tool** | A function that Claude can call | Claude needs data or an action it doesn't have | `board`, `space`, `send` |
| **MCP server** | A separate program with tools for any AI app | The tools should work outside Claude Code too | None |

In the official documentation, a plugin with a hooks module is called a **mod**. Same thing, shorter name.

### Should you write instructions or code?

Suppose you never want Claude to delete your `backups` folder.

You could write a skill that says "never delete the backups folder". Claude will read it and nearly always stick to it. But it's a request, and Claude makes up its own mind.

Or you could write a hook that looks at each command before it runs and refuses the ones that touch `backups`. That's code. It runs every single time, and no clever wording gets around it.

So use a skill when you want good judgement ("write release notes the way we like them"), and a hook when there must be no exceptions.

### Isn't this a VS Code extension?

It looks like one. Groot's panel sits inside VS Code, after all. But Groot is a plugin for Claude Code, and it's the Claude extension that draws it there. The two know about different things:

| | Claude Code plugin | VS Code extension |
| --- | --- | --- |
| Runs in | Claude Code: VS Code, desktop, terminal | Only VS Code |
| Knows about | The chat, tools, agents and turns | Files, the cursor, menus, themes |
| Draws with | A few elements such as Box, Text and Button | A full web page |
| To get started | A folder and a text editor | A project, and packages once it grows |

If your idea is about Claude's work, make a plugin. If it's about the editor, make an extension. Chapter 15 builds a tiny extension so that you've seen both.

## Four words you'll see everywhere

An **event** is something that happened: the chat started, a tool is about to run, you typed a command, a pane needs drawing.

A **hook** is a function of yours that gets called when an event happens. You've met this idea if you've ever set an alarm: you say what should wake you, and what happens then.

The **state** is what your plugin knows right now, such as "3 glasses".

A **pane** is the area next to the chat where your plugin draws.

They fit together in a circle:

<!-- picture: loop -->

If you understand that picture, you understand most of Groot.

## Just enough TypeScript

TypeScript is JavaScript plus notes about what each thing is ("this is a number"). Your editor reads those notes and complains when something doesn't add up, before you've even run it. Files end in `.ts`, or `.tsx` if they also contain drawings.

Skim this part now and come back when a line in an example puzzles you.

### Names for values

```ts
const name = "Groot";   // stays as it is
let count = 0;          // may change
count = count + 1;
```

### Functions

A function takes something in and gives something back. These two do exactly the same:

```ts
function double(n: number) { return n * 2; }
const double = (n: number) => n * 2;
```

You'll mostly see the second form, with the arrow. The `: number` is one of those notes. If you write `double("hello")`, your editor underlines it.

### Objects

An object keeps several values together, each with a name.

```ts
const task = { id: "T-1", title: "Fix the export", isDone: false };

task.title;                  // "Fix the export"
const { id, title } = task;  // takes two of them out at once
```

To change one, we make a copy with the change in it. The three dots mean "everything that's in here":

```ts
const finished = { ...task, isDone: true };
// { id: "T-1", title: "Fix the export", isDone: true }
```

### Lists

```ts
const tasks = [
  { title: "Fix the export", isDone: true },
  { title: "Slow search", isDone: false },
];

tasks.map((one) => one.title);       // ["Fix the export", "Slow search"]
tasks.filter((one) => !one.isDone);  // only the second one
```

`map` turns every item into something else. `filter` keeps some of them.

### Small shortcuts

```ts
`${title} is ready`         // "Fix the export is ready"
isDone ? "Done" : "Open"    // if isDone then "Done", otherwise "Open"
name ?? "No name"           // name, or "No name" if there isn't one
```

### Wait for something slow

Reading a file takes a moment. Asking a website takes longer. You write `await` in front of such a call, and the function pauses there until the answer is in. A function that does this has to be marked `async`.

```ts
const countLetters = async () => {
  const text = await $.fs.read("notes.txt");
  return text.length;
};
```

Everybody forgets an `await` now and then. You'll notice, because `[object Promise]` shows up where your text should be. A promise is what you get when you don't wait: a note saying "the answer will come".

### When something can go wrong

```ts
try {
  await $.store.set("count", 3);
} catch {
  $.ui.toast("The count could not be saved.");
}
```

If anything inside `try` fails, the code jumps to `catch` instead of stopping altogether.

### Drawing

This looks like HTML in the middle of the code. It's called JSX, and it describes what should be on the screen. Curly brackets drop a value in.

```tsx
<Box gap={1}>
  <Text bold>{title}</Text>
</Box>
```

### Use code from another file

```ts
// numbers.ts
export const double = (n: number) => n * 2;

// register.tsx
import { double } from "./numbers";
```

## Try it

Think of one thing you'd like to see beside your chat, or something you keep telling Claude over and over. Look at the table of five parts again. Which one would it be?

Write it down. In chapter 3 you'll build the skeleton that it can grow on.

## Read more

- [Plugins overview](https://code.claude.com/docs/en/plugins) and [Mods overview](https://code.claude.com/docs/en/plugins/mods/overview), the official introductions
- [Learn web development](https://developer.mozilla.org/en-US/docs/Learn_web_development), a free course that starts at zero
- [How to use promises](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS/Promises), if `await` still feels like magic
- [The TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
