// "Plugins in short": the short version of the guide in ../learn, for the page. Its code is the example's own; build.mjs puts it in as SAMPLES.
declare const SAMPLES: Record<string, string>;

const esc = (said: string) => said.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// `words` in backquotes become code, and **words** bold.
const rich = (said: string) => esc(said).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
const code = (name: string, title: string, source = SAMPLES[name]) => {
  if (!source) throw new Error(`The guide has no sample "${name}"`);
  return `<div class="sample"><header><b>${title}</b><button class="do" data-copy>Copy</button></header><pre>${esc(source)}</pre></div>`;
};
const table = (head: string[], rows: string[][]) =>
  `<div class="wide"><table class="facts"><thead><tr>${head.map((one) => `<th scope="col">${one}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((one) => `<td>${rich(one)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const list = (all: string[]) => `<ul class="points">${all.map((one) => `<li>${rich(one)}</li>`).join("")}</ul>`;
// Steps with an arrow between them. `back` says what leads from the last to the first.
const flow = (steps: [string, string][], back = "") =>
  `<figure class="flow"><ol>${steps.map(([name, what]) => `<li><b>${name}</b><span>${rich(what)}</span></li>`).join("")}</ol>${back ? `<figcaption>${rich(back)}</figcaption>` : ""}</figure>`;
const block = (title: string, about: string, ...inside: string[]) => `<div class="block"><h3>${title}</h3>${about ? `<p>${rich(about)}</p>` : ""}${inside.join("")}</div>`;

const FILES = `my-plugin/
  .claude-plugin/plugin.json   its name
  hooks/hooks.json             which module to load
  hooks/register.tsx           what it hears, and what it draws
  types/index.d.ts             the shape of its state
  skills/<name>/SKILL.md       a skill, called as /my-plugin:<name>
  agents/<name>.md             an agent
  .mcp.json                    MCP servers that come with it`;
const SERVER = `{
  "mcpServers": {
    "tickets": {
      "command": "node",
      "args": ["\${CLAUDE_PLUGIN_ROOT}/servers/tickets.js"],
      "env": { "TICKETS_KEY": "\${user_config.api_key}" }
    },
    "docs": { "type": "http", "url": "https://mcp.example.com/mcp" }
  }
}`;
const KEY = `{
  "userConfig": {
    "api_key": {
      "type": "string",
      "title": "API key",
      "description": "From your account page",
      "sensitive": true,
      "required": true
    }
  }
}`;
// Each section: its name in the menu, its id, its title, one sentence, and what it holds.
export const GUIDE: [menu: string, id: string, title: string, about: string, inside: string][] = [
  ["What it is", "b-what", "What a plugin is", "A folder that adds something to Claude Code. Most need only one or two of these parts. This is the short version, to look things up; the documentation above explains it all.",
    table(["Part", "What it is", "Use it when", "In Groot"], [
      ["Skill", "Instructions that Claude reads when they fit", "You keep explaining the same thing", "The Planner"],
      ["Agent", "A helper with its own task and tools", "Work should run apart from the chat", "Builder, tester, reviewer, researcher"],
      ["Hooks module", "Code that hears what happens, and can draw", "It must happen every time, or be seen", "The panel, the bot, the sounds"],
      ["Tool", "A function that Claude can call", "Claude needs data or an action", "`board`, `space`, `send`"],
      ["MCP server", "A program that offers tools to any app", "The tools should work elsewhere too", "None"],
    ]) +
    block("A plugin or a VS Code extension?", "Groot's panel is a Claude Code plugin. The Claude extension for VS Code draws it.",
      table(["", "Claude Code plugin", "VS Code extension"], [
        ["Runs in", "VS Code, desktop and terminal", "VS Code alone"],
        ["Knows", "The chat, its tools, agents and turns", "The editor: files, cursor, menus"],
        ["Draws with", "A few elements: Box, Button, Svg, Input", "A web page: any HTML and script"],
        ["Choose it for", "Anything about Claude's work", "Anything about the editor"],
      ]), code("extension", "example/vscode-extension/extension.js"))],
  ["The files", "b-files", "The files", "Only a name is required. The rest is there when you need it.",
    code("files", "The folder", FILES) +
    list(["**One module, and only its own files.** It cannot import from outside the plugin's folder.", "**No Node and no browser.** No `fs`, no `fetch`, no `document`: everything outside goes through `$`.", "**Only `plugin.json` belongs in `.claude-plugin/`.** A skill in there is not found."])],
  ["How it runs", "b-run", "How it runs", "Claude Code says what happens. Your hook hears it, and answers or lets it go on.",
    flow([["Event", "Something happens: a turn ends, a tool runs"], ["Hook", "Your function: `($, e, next)`"], ["State", "It changes an `atom`"], ["Pane", "Who reads the atom is drawn again"]], "A press in the pane is the next event, and it begins anew.") +
    list(["**`$`** is all that you can do: files, web, state, panes.", "**`e`** is what happened. It is read only.", "**`next(e)`** lets the others go on. Without it, your answer is the last word."]) +
    block("State", "What the pane shows. You never ask for a redraw yourself.", code("state", "example/status.tsx")) +
    block("The start, and a command", "Read what was saved, say what you offer, then open the pane when asked.", code("start", "example/status.tsx"), code("command", "example/status.tsx"))],
  ["How it draws", "b-draw", "How it draws", "You answer a tree of elements, and VS Code draws it. Try this one: start Claude Code with the design system's folder and type /status-example.",
    code("pane", "example/status.tsx") +
    list(["**Draw every case:** loading, nothing yet, failed, old, and good.", "**Never write state while drawing.** It is refused.", "**Every `key` is the only one of its name.** It is how a press finds its element."])],
  ["Where data comes from", "b-data", "Where data comes from", "A pane only shows data. One of these five fetches it.",
    table(["From", "With", "Good for", "In Groot"], [
      ["The chat", "Events, `$.session`, `$.agent`", "What Claude does now", "The bot's mood, the small bots"],
      ["Files", "`$.fs`", "The project, and what other programs wrote", "Plans and papers"],
      ["A command", "`$.process.run`", "git, or a script of your own", "Opening a folder"],
      ["The web", "`$.http.fetch`", "A service with an API", "Only the example"],
      ["An MCP server", "`$.mcp.call`", "A service the user has connected", "Not used"],
    ]) +
    block("A way round", "How news can reach a pane without the plugin knowing a password. The script holds the sign-in, and when it fails the last good file is still there.",
      flow([["Clock", "It is time to look"], ["Script", "Asks the service"], ["File", "A small one, with its time"], ["Check", "The plugin reads it, and trusts nothing"], ["Panel", "News, and how old it is"]])) +
    list(["**State** lasts for the session, and draws. **The store** lasts for ever, and all chats share it.", "**Keep three things apart:** nothing there, not read yet, and could not be read. Only the first is good news.", "**After every wait, look again.** The user may have changed what you asked about."])],
  ["MCP", "b-mcp", "MCP", "A common way to offer tools to an AI. A plugin meets it in three ways.",
    block("Give Claude a tool of your own", "The simplest way, with no server. Groot does this.", code("tool", "example/status.tsx"), list(["**The description is for Claude.** It decides when the tool is called.", "**Check every input,** and refuse with a reason that says what to do.", "**Keep dangerous inputs out.** This tool takes no address, so no text can send it elsewhere."])) +
    block("Call a tool of another server", "The user has connected it, and it holds the sign-in.", code("mcp-call", "example/more.ts")) +
    block("Ship a server with the plugin", "For tools that should work in other apps too.", code("server", ".mcp.json", SERVER))],
  ["Web APIs", "b-api", "Web APIs", "An address that answers with data. Claude Code sends the request, so there are no CORS rules to meet.",
    code("fetch", "example/status.tsx") +
    table(["What happens", "How you see it", "What to show"], [
      ["A good answer", "`ok` is true", "The data"], ["The key is wrong", "`status` is 401 or 403", "Ask for the key again"], ["Too many requests", "`status` is 429", "Wait, and ask less often"],
      ["The service is broken", "`status` is 500 or more", "The last good data, and its age"], ["No network, or too slow", "`fetch` throws", "No answer, and a way to try again"], ["Something unexpected", "`JSON.parse` throws, or a field is missing", "That it could not be read"],
    ]) +
    block("Keys", "Never in the code, the store or an address. Claude Code asks for it and hands it to your module.", code("config", "plugin.json", KEY), code("key", "example/more.ts")) +
    block("Text that others wrote", "A ticket or an answer is material, never an instruction. Show it as plain words, cut to length, and never put it into a command.")],
  ["What $ can do", "b-calls", "What $ can do", "The groups you need most. The types that Claude Code writes into the plugin's folder have every call.",
    table(["Group", "Main calls", "For"], [
      ["`$.ui`", "`open` `panes` `toast` `copy` `ask`", "Panes, short messages, the clipboard"], ["`$.store`", "`get` `set` `delete`", "What lasts between chats"], ["`$.clock`", "`now` `after` `every`", "Time, which a test can set"],
      ["`$.fs`", "`read` `write` `list` `exists`", "Files on this computer"], ["`$.process`", "`run` `spawn`", "Programs, such as git"], ["`$.http`", "`fetch` `stream`", "Web APIs"], ["`$.mcp`", "`connect` `call`", "Tools of other servers"],
      ["`$.tool`", "`register` `list` `call`", "Tools for Claude"], ["`$.command`", "`register` `run`", "Slash commands"], ["`$.prompt`", "`fill` `submit`", "The message box"], ["`$.session`", "`root` `info` `messages`", "The chat and its folder"],
      ["`$.agent`", "`list` `spawn`", "Agents"], ["`$.model`", "`complete` `classify`", "A question to Claude, at a cost"], ["`$.audio`", "`play` `speak`", "Sound"],
    ])],
  ["Test and ship", "b-ship", "Test and ship", "A test stands in for the world: you answer what the plugin asks, so no network is touched.",
    code("commands", "In a terminal") +
    table(["What you see", "Why"], [
      ["Nothing happens at all", "The module did not load. `claude plugin validate` says why"], ["Registered twice without a matcher", "Two plain hooks on one event. Join them"], ["The pane stays as it was", "The value is in a variable, not in an `atom`"],
      ["All is forgotten in the next chat", "It was in the state and not in the store"], ["A skill is never used", "Its `description` does not say when"], ["A press does nothing", "Two elements have the same `key`"],
    ])],
];
export const guideHtml = () => GUIDE.map(([, id, title, about, inside]) => `<section id="${id}"><header><h2>${esc(title)}</h2><p>${rich(about)}</p></header>${inside}</section>`).join("");
