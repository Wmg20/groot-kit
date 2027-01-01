# Groot's system design

**You will learn:** which parts Groot is made of, what passes between them, where each thing is kept, and why it was built this way.

> Groot is the task panel that this kit was made for. It is a private plugin, so its own files aren't in this repository. This chapter is here as an example of how a bigger plugin fits together.

This chapter is the map. The next one takes you to the files.

## What Groot has to do

Groot answers one question: what needs me now? It shows your tasks beside the chat, the most urgent first, and it shows what Claude and its agents are doing at the moment.

It doesn't plan or write code itself. Claude does that. Groot remembers, shows, and passes your presses on.

## The whole system

<!-- picture: system -->

Read it from the top. Something happens: you press a button, Claude calls a tool, a clock ticks. One of Groot's hooks hears it and works out what changed. It writes that into the state, and the panel is drawn again.

Two rules keep this simple:

- The panel draws only what is in the state. It never fetches a task while drawing.
- What has to survive the chat is saved on disk. The state is a copy of it for as long as the chat is open.

## The parts

| Part | Its job | Where |
| --- | --- | --- |
| Hooks | Hear events and decide what changes | `hooks/register.tsx` |
| Tools | Let Claude save the board, find the papers, or send work out | `hooks/project.ts`, `hooks/register.tsx` |
| State | Holds what the panel shows | `types/index.d.ts` |
| Panel | Turns the state into rows, buttons and a bot | `hooks/register.tsx` |
| Kit | Draws them, and knows nothing about tasks | `kit/`, the one you have here |
| Planner | Tells Claude how to plan | `skills/planner/` |
| Agents | Build, test, review and research | `agents/` |

## Follow a task to the board

You ask the Planner to plan "Fix the export". This is what happens until the task is on your screen:

<!-- picture: saving -->

1. Claude asks `space` where this project keeps its papers. Groot answers with a folder, and with the tasks that are open now.
2. Claude writes the plan into that folder.
3. Claude sends the whole list of tasks to `board`.
4. Groot checks the list. If a task has no title, or two share an id, it refuses and says why, so Claude can put it right.
5. Groot keeps a copy of the old board and saves the new one. If an open task is missing from the new list, it tells Claude, and the panel offers to bring the old board back.
6. Groot reads everything again, and the panel shows the task.

Claude always sends the whole board, never a single change. That's more text, but there is no half-changed board to repair afterwards.

## Follow a press

<!-- picture: pressing -->

Starting a task doesn't start Claude. Groot only puts the words in the message box, and you press Enter. So you always see what is about to be asked, and can change it.

"Check now" is different. It sends its question straight away, because that's all the button is for.

## Follow an agent

When an agent is at work, you see a small bot. Groot learns about it in two ways:

- While an agent runs, Groot asks Claude Code every five seconds which agents there are.
- Each time an agent uses a tool, a hook sees which one. Reading a file looks different from running a test.

If the question gets no answer, Groot leaves the bots as they are and asks again. No answer doesn't mean that nobody is working.

## Send work to another tool

The reviewer and the researcher can also run on Codex, another company's coding tool. Your code then leaves for that company, so there are more checks on this road than on any other:

<!-- picture: outside -->

It's off until you allow it for the project. At most two runs go on at once, and each is stopped after 15 minutes. If you've moved to another project by the time the report comes, Groot drops it.

## Where things are kept

| What | Where | How long |
| --- | --- | --- |
| The board, your settings, what you finished today | Groot's store, with the project's folder in the key | Until it is replaced |
| Plans, PRDs, prototypes, older boards | The project's space, a folder outside your repository | Until you delete them. Of the older boards only the latest stay |
| What the panel shows, and what is open or folded | The state | Until the chat ends |
| Timers and runs at work | Plain variables | Until the next reload |

## What runs by itself

| How often | What |
| --- | --- |
| Every 5 seconds | Which agents are at work, while there are any. |
| Every minute | How long each agent has been at it |
| Every 5 minutes | The age of the board, so "5 min ago" doesn't stand there for an hour |

After each of Claude's turns Groot reads everything again as well. The clocks only cover what happens in between.

## Why it is built this way

Each of these decisions costs something. Here is what we got for it, and what we paid.

| Decision | What it gives | What it costs |
| --- | --- | --- |
| The project comes from the chat, never from Claude | One project's tasks can't land in another's list | You can't look at another project's board from here |
| The panel only reads the state | It draws fast, and it's easy to test | Every fact has to be put into the state first |
| The whole board is saved each time | It is never half changed | Claude sends more text, and could forget a task. That's why Groot checks for it |
| One function decides the bot's mood | There is one answer to "why does it look like that?" | A new mood has to find its place among the others |
| Each board is lines of text | You, Claude and a script can all read it | No searching or sorting, as a database would give you |

## When something goes wrong

| What fails | What Groot does |
| --- | --- |
| The board can't be read | It keeps showing the last one. If there is none yet, it says so and lets you try again |
| The papers can't be reached | The board still works, without its links to papers |
| The plugin is reloaded halfway through | Everything that said "busy" goes back to "no" at the start |
| The project's folder was moved | It asks whether this is the same project before it joins the two |

The idea behind all of them: never show a guess as if it were a fact.

## How a change reaches you

<!-- picture: release -->

New work is made in a test copy, so a mistake there can't break the Groot that you use every day. The copy that you use is locked, and only the release script opens it. It runs all the checks first, and it can put the last version back.

## Try it

Pick something you'd like Groot to do, such as a sound when a pull request is merged. Find its way through the big picture: which event starts it, what changes in the state, what has to be saved, and who shows it? If you can answer all four, you have a design.

## Read more

- Chapter 12 shows which file does what
- Chapter 4 explains hooks, the state and the store
- [How plugins work](https://code.claude.com/docs/en/plugins)
