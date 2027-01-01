# Words and links

## The words

| Word | Means |
| --- | --- |
| **Agent** | A second Claude that gets one job and comes back with a report |
| **API** | A way for one program to ask another for something |
| **Atom** | One value of the state. When it changes, what shows it is drawn again |
| **Await** | Wait for an answer that takes time |
| **CLI** | A program that you use by typing in a terminal, such as `claude` |
| **Component** | A ready-made piece of a pane: a button, a row, a table |
| **Event** | Something that happened, and that a plugin can hear |
| **Hook** | A function of yours that's called when an event happens |
| **JSON** | A way to write data as text: `{ "name": "Groot" }` |
| **JSX** | Drawings written inside TypeScript: `<Box>…</Box>` |
| **Key** | For an API: a long password. For an element: its own name in a pane. For the store: the name of a drawer |
| **Look** | A full set of colours for the kit |
| **Manifest** | The file that says what a plugin or extension is: `plugin.json`, `package.json` |
| **Marketplace** | A list of plugins that others can install from |
| **Matcher** | The part of `on(…)` that says which events you want |
| **MCP** | The agreed way in which AI apps use tools of others |
| **Mod** | The official name for a plugin with a hooks module |
| **Module** | A file of code that others can import |
| **Pane** | The area beside the chat in which a plugin draws |
| **Prompt** | What is said to Claude |
| **Schema** | A description of which inputs something takes |
| **Skill** | A page of instructions that Claude reads when it fits |
| **State** | What a plugin knows right now. It is gone when the chat ends |
| **Store** | What a plugin keeps on the disk |
| **Surface** | Where it is drawn: VS Code, desktop, terminal, mobile |
| **SVG** | A picture written as text |
| **Token** | In design: a named size or colour. With AI: a piece of a word, by which use is counted |
| **Tool** | A function that Claude can call |
| **Turn** | From your message until Claude is done |
| **Type** | A note on what kind of thing a value is |
| **Webview** | A web page inside VS Code |

## The links

We opened and read these on 1 January 2027. The ones with a star we only know from the official index.

If you only have time for three, take these: [Mods overview](https://code.claude.com/docs/en/plugins/mods/overview), [Draw in the interface](https://code.claude.com/docs/en/plugins/mods/interface) and [What is MCP?](https://modelcontextprotocol.io/docs/getting-started/intro).

### Claude Code

| Page | What you learn there |
| --- | --- |
| [Overview](https://code.claude.com/docs/en/overview), [Quickstart](https://code.claude.com/docs/en/quickstart) | Where it runs, how to install it, a first change |
| [Use it in VS Code](https://code.claude.com/docs/en/vs-code) | Install the extension and start a chat |
| [Plugins overview](https://code.claude.com/docs/en/plugins) | What a plugin can hold |
| [Create a plugin](https://code.claude.com/docs/en/plugins/create) | One from an empty folder |
| [Manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference) | Every field of `plugin.json` |
| [Settings](https://code.claude.com/docs/en/settings) | Which settings file does what |
| [Create a marketplace](https://code.claude.com/docs/en/plugin-marketplaces) | Sharing |

### Plugins with code ("mods")

| Page | What you learn there |
| --- | --- |
| [Overview](https://code.claude.com/docs/en/plugins/mods/overview) | What a mod is and can draw |
| [Create a mod](https://code.claude.com/docs/en/plugins/mods/create) * | A first one |
| [React to events](https://code.claude.com/docs/en/plugins/mods/events) | Hooks: watch, change, answer |
| [Draw in the interface](https://code.claude.com/docs/en/plugins/mods/interface) | Panes and elements |
| [Gallery](https://code.claude.com/docs/en/plugins/mods/gallery) * | What can be drawn, in pictures |
| [Use the API](https://code.claude.com/docs/en/plugins/mods/api) *, [Reference](https://code.claude.com/docs/en/plugins/mods/reference) * | All that `$` can do |
| [Test](https://code.claude.com/docs/en/plugins/mods/test), [Troubleshoot](https://code.claude.com/docs/en/plugins/mods/troubleshoot) * | Tests, and what to do when it fails |

### Skills, agents, hooks, MCP

| Page | What you learn there |
| --- | --- |
| [Skills](https://code.claude.com/docs/en/skills) | Writing a `SKILL.md` |
| [Subagents](https://code.claude.com/docs/en/sub-agents) | Helpers with tools of their own |
| [Hooks guide](https://code.claude.com/docs/en/hooks-guide), [Hooks reference](https://code.claude.com/docs/en/hooks) | Shell commands as hooks, without a plugin |
| [Evals](https://code.claude.com/docs/en/plugin-evals) | Testing what Claude does with your plugin |
| [MCP in Claude Code](https://code.claude.com/docs/en/mcp) | Connecting servers |
| [What is MCP?](https://modelcontextprotocol.io/docs/getting-started/intro), [Architecture](https://modelcontextprotocol.io/docs/learn/architecture), [Build a server](https://modelcontextprotocol.io/docs/develop/build-server) | MCP from the ground up |

### VS Code

| Page | What you learn there |
| --- | --- |
| [Your first extension](https://code.visualstudio.com/api/get-started/your-first-extension) | A first one, with F5 |
| [Webviews](https://code.visualstudio.com/api/extension-guides/webview) | Pages of your own, and messages |
| [API](https://code.visualstudio.com/api/references/vscode-api), [Activation events](https://code.visualstudio.com/api/references/activation-events) | To look things up |
| [Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) | Handing it on |

### The basics

| Page | What you learn there |
| --- | --- |
| [Learn web development](https://developer.mozilla.org/en-US/docs/Learn_web_development) | HTML, CSS and JavaScript from zero |
| [Promises](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS/Promises) | `await`, and what is behind it |
| [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html), [JSX](https://www.typescriptlang.org/docs/handbook/jsx.html) | The language of our plugins |
| [Overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview), [Status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) | How programs talk over the web |
| [SVG from scratch](https://developer.mozilla.org/en-US/docs/Web/SVG/Tutorials/SVG_from_scratch), [CSS animations](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_animations/Using_CSS_animations) | Pictures, and how they move |
| [Contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | Why words need 4.5 to 1 |
| [About version control](https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control) | What git is for |

### In this repository

| File | What it holds |
| --- | --- |
| [KIT.md](../KIT.md) | The kit in short, and all its rules |
| [VSCODE.md](../VSCODE.md) | What VS Code allows, and what not |
| [WRITING.md](../WRITING.md) | How Groot words things |
| [REFERENCES.md](../REFERENCES.md) | Where the ideas for the design came from |
| [index.html](../index.html) | All components, to see and press |
