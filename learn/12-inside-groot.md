# Inside Groot

**You will learn:** what happens behind Groot's panel, and which file does what. Chapter 11 shows how the parts work together.

> Groot is the task panel that this kit was made for. It is a private plugin, so its own files aren't in this repository. This chapter is here as an example of how a bigger plugin fits together.

<!-- picture: panel -->

If you've read chapter 9, you can already take this apart. There's a strip at the top, a tag, a row that's open for business, and a section with one more row in it. The rest of this chapter is about where the contents come from.

## The folders

```
groot/
  .claude-plugin/plugin.json   its name and version
  hooks/
    hooks.json                 points to register.tsx
    register.tsx               the heart: every hook, and the panel
    *.ts                       one file for each subject
    *.test.tsx                 the tests
  design-system/               this kit, its pages and examples, this guide
  skills/                      instructions for Claude, such as the Planner
  agents/                      builder, tester, reviewer, researcher
  types/index.d.ts             what its state looks like
  sounds/                      the clips
  evals/                       tests in which Claude really uses the skills
```

Nobody reads `register.tsx` from top to bottom. It's nearly three thousand lines. You search it for the event you're interested in, and that works in any plugin.

The other files in `hooks/` each look after one thing:

| File | What it looks after |
| --- | --- |
| `project.ts` | Which project this chat belongs to, and so which board to show |
| `space.ts` | Each project's folder for plans and papers |
| `crew.ts` | The agents that are at work |
| `team.ts` | Agents that run on other tools than Claude |
| `tools.ts` | How to talk to those tools |

## The board is just lines of text

All your tasks are in one piece of text, with a line for each. Groot keeps it in its store, under the name of your project. A line looks something like this:

```
me | T-1 | Fix the export | needs: table or plain text?
```

Groot cuts each line at the `|` and gets a task. In the code that's hardly more than this:

```ts
source.split("\n").map((row) => row.split("|").map((part) => part.trim()))
```

Why not a proper database? Because anyone can read a line of text: you, Claude, or a script.

## Who talks to whom

<!-- picture: parts -->

The Planner is a skill. It tells Claude how to plan: look for what's blocking first, write things down, save the board with Groot's tool.

The builder, tester, reviewer and researcher are agents that do the work. Each one only gets the tools it needs. The reviewer, for instance, can't change any files, so you never have to worry that it "fixed" something along the way.

The panel doesn't do any work at all. It reads the board and shows it.

Since they only meet at the board and in the plans, you can rewrite one without touching the others.

## What happens when a chat opens

1. Claude Code calls `register`, and Groot says what it wants to hear.
2. At `session.start` it registers `/groot` and reads your settings from the store.
3. `project.ts` works out which project you're in.
4. The panel shows a splash screen right away, so you're not staring at an empty pane.
5. The board gets read, and the splash makes way for your tasks.
6. Claude gets its three tools: `board`, `space` and `send`.
7. Three clocks start. One looks after the agents, one looks for news, and a slow one makes sure that "5 min ago" turns into "10 min ago".

## Why is the bot walking?

Let's follow one thing all the way through.

<!-- picture: event -->

The interesting step is the fourth. No hook ever says "walk now". They only note facts: Claude is busy, something is waiting, a task is broken. Then one function looks at all the facts and decides. Here it is, slightly shortened:

<!-- file: hooks/register.tsx -->
```ts
function moodOf(tasks, isBusy, glad, waiting, isRunning) {
  if (waiting) return ACTIVITY.permission;                          // you're needed: knock
  if (isJoy(glad)) return glad;                                     // good news: dance
  if (isBusy) return isRunning ? ACTIVITY.tool : ACTIVITY.thinking; // Claude works
  const mine = tasks.filter((t) => t.group === "me");
  if (mine.length > 0) return mine.some((t) => hasBreak(t.status)) ? "alarm" : "call";
  if (hourNow() >= 20 || hourNow() < 6) return "tired";             // it's late
  if (tasks.some((t) => t.group === "doing")) return "watch";
  return "sleep";
}
```

Read it from the top, and you have the bot's priorities. A question for you beats everything, even a party. And yes, after eight in the evening it gets tired.

If five hooks could each set the mood, they'd keep overruling each other, and you'd never find out who did it. With one function, "why does it look like that?" always has an answer.

## Three tools for Claude

| Tool | Claude uses it to | What Groot makes sure of |
| --- | --- | --- |
| `board` | Save the board | It's saved for the project that this chat belongs to |
| `space` | Find the folder for a task's papers | No project sees another one's |
| `send` | Start an agent on another tool | You've allowed it for this project |

Take `board`. Claude doesn't get to say which project it's for. Groot works that out from the chat. Claude hardly ever makes mistakes with that sort of thing, but "hardly ever" would still mean that one day your tasks land in somebody else's list. So we don't ask.

## Before you change a plugin this size

Find the file in the table above. Read the tests next to it, because they tell you what somebody cared about enough to protect. Change one thing and write a test for it. Run all the tests. Then look at the result in VS Code: wide, narrow, in a dark look and in a light one.

Keep two copies: one for trying things out, and one that you use every day. New work starts in the first, so a mistake never costs you your working day.

## Try it

Your plugin has a bot too, if you use the kit. Write a `moodOf` for it: three facts at most, one function, the most urgent first. Then make it knock when Claude needs your permission. You need `session.state` for that, and chapter 10 shows the rest.
