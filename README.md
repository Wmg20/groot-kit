# Groot Kit

[![check](https://github.com/Wmg20/groot-kit/actions/workflows/check.yml/badge.svg)](https://github.com/Wmg20/groot-kit/actions/workflows/check.yml)

A pixel-style design system, a UI kit and a beginner's guide for building Claude Code plugins that draw their own panes.

![A chat with a small orange bot on top. It tells that a task needs an answer, and a panel opens beside the chat with the list of tasks. When the work is done, the bot puts up a green flag.](media/demo.webp)

*The demo on the website: a task panel, drawn with the kit.*

- **The kit:** buttons, rows, tables, charts, forms, tabs and a small animated bot, in twelve colour themes.
- **The guide:** 17 chapters, from "what is a plugin" to tests and sharing. You don't need to have built one before.
- **The examples:** a water counter, a pane that checks whether a website is up, and a tiny VS Code extension.

## Have a look

- **[The design system](https://wmg20.github.io/groot-kit/)** shows every component, with its code
- **[The guide](https://wmg20.github.io/groot-kit/learn.html)** teaches you to build a plugin

Both also work offline: download this repository and open `index.html` or `learn.html`.

## Try it in Claude Code

```sh
claude plugin marketplace add Wmg20/groot-kit
claude plugin install groot-kit@groot-kit
```

Start a new chat in VS Code or the desktop app, and type `/groot-kit`. The terminal can't show it, because it has no pictures.

## Build your own plugin

```sh
npx github:Wmg20/groot-kit create my-plugin
claude --plugin-dir my-plugin
```

Then type `/my-plugin` in VS Code or the desktop app. You get a small working plugin: a bot that follows Claude, a button, a setting, and tests for them. You need [Node.js](https://nodejs.org) 18.17 or later, and Git.

The kit is copied into your plugin, because a plugin can only use code from its own folder. To get a newer kit later, run this in your plugin's folder:

```sh
npx github:Wmg20/groot-kit update
```

It changes only `kit` and `sounds`. If you changed a file in there, it stops and tells you which one.

Already have a plugin? Copy the `kit` and `sounds` folders into it, and `LICENSE` into `kit`. This is how you draw with it:

```tsx
import { createKit, lookOf, paneWidth } from "../kit";

const kit = createKit($.ui.resolve(e), lookOf("airy"), paneWidth(e.props.bodyColumns));

return kit.sheet([
  kit.tag("Now"),
  kit.row({ key: "a1", id: "A-1", name: "Fix the check", state: "broken", line: "One test fails", isOwn: true, onPress }),
]);
```

New to this? Start with chapter 3 of the guide: it builds a whole plugin, step by step. Know your way around? [KIT.md](KIT.md) has everything the kit can do, and [VSCODE.md](VSCODE.md) has the limits.

## Work on the kit

You need [Bun](https://bun.sh) to build the two pages, and the `claude` command for the tests.

```sh
bun preview/build.mjs     # builds index.html and learn.html
claude plugin validate .
claude plugin test .
npm test                  # tests the command that makes plugins
```

GitHub runs these checks on every upload, and once a week with the newest Claude Code. Plugins that draw are still new, so a later version may need changes here. The kit was last tried by hand with Claude Code 2.1.358.

[CHANGELOG.md](CHANGELOG.md) says what each version brings.

## Licence

[MIT](LICENSE). Use it, change it and share it, also in paid work. Keep the copyright notice with it.

## Not official

This is a personal project. It has no connection to Anthropic, Marvel or Disney, and none of them has approved it. Claude is a trademark of Anthropic.
