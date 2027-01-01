# Start here

Say you'd like to see something next to your Claude chat: how many glasses of water you've had, which of your tasks is stuck, whether a website is still up. Claude Code lets you build that yourself. It's called a plugin, and this guide shows you how to make one even if you've never done it before.

<!-- picture: window -->

## What you need to know already

You should be able to open a terminal and have a chat with Claude Code. If you've seen some JavaScript, good. If not, chapter 2 explains the handful of things you need in order to read the examples.

You don't have to memorise anything. Every new word is explained where it first turns up, and chapter 17 has them all in one list.

## What you'll be able to do

After chapter 3 you'll have a working plugin that you built yourself, with a pane, buttons and a number it remembers. By the end you'll be able to fetch data from a web service and show it, draw a pane that looks like Groot, and open Groot's own code and know where you are.

## Where to begin

You don't have to read all of it. Pick the line that sounds like you:

| You want to | Read |
| --- | --- |
| Learn it properly | The chapters in order. Do chapter 3 at the keyboard |
| Get something on the screen today | Chapter 3, then 5 |
| Show data from a service | Chapters 6, 7 and 8 |
| Make it look like Groot | Chapters 9 and 10 |
| See how a big plugin is built | Chapters 4, 11, 12 and 14 |
| Look something up | Chapter 16 for calls and events, 17 for words and links |

Most chapters end with something to try. Do at least a few of them. You'll learn more from a pane that stubbornly stays empty than from three pages of text.

## What to install

1. **Claude Code**, in VS Code or in the terminal. For the panes in this guide you need VS Code or the desktop app, because the terminal can't show pictures.
2. **An editor.** If you have VS Code, you're done.
3. **The `claude` command** in your terminal, which checks and tests plugins. Type `claude --version`. If you get `command not found`, the [quickstart](https://code.claude.com/docs/en/quickstart) shows how to install it.

That's everything. You don't need a build tool, because Claude Code reads TypeScript directly.

## Can you trust the code in here?

The longer examples aren't typed into this page by hand. They're copied out of plugins that run and have tests: [the water counter](../example/first-plugin/), [the status pane](../example/status.tsx) and [a few extra functions](../example/more.ts). Most of the panes you see in pictures were drawn by the same code that Groot uses.

> Everything was checked against Claude Code 2.1.358 on 1 January 2027. Plugins that draw are still new and they do change. If something here doesn't match what you see after an update, believe the types on your own computer (chapter 16 shows where they are).
