# MCP

**You will learn:** what MCP is, and how to give Claude a tool, use somebody else's, or pack a whole server into your plugin.

## What it is

Ask Claude what's in your calendar on Friday, and it can't know. Someone has to give it a tool for that.

Now imagine that every AI app wanted its tools built in a different way. Whoever makes the calendar would have to write the same thing five times. **MCP** (the Model Context Protocol) is the agreement that stops this from happening. It works like a power socket: because everybody uses the same shape, any plug fits.

There are two sides. The **server** is a small program that offers tools, such as `list_events`. The **client** is the app that uses them, which for us is Claude Code. Despite its name, a server can run on your own laptop.

<!-- picture: mcp -->

Type `/mcp` in a chat to see which servers you're connected to.

As the author of a plugin, you'll meet MCP in three ways.

## Way 1: give Claude a tool of your own

This is the easiest, and it's all that Groot does. You don't need a server for it. First you describe the tool:

```ts
await $.tool.register({
  name: "check_status",
  description: "Asks whether the service is up. Use it when the user asks why something does not load.",
  inputSchema: { type: "object", properties: {} },
});
```

Then you answer when Claude calls it:

<!-- look:
await check( :: Does the same check as the button in the pane.
return { deny :: Says no, and when to try again.
return { result :: What Claude gets to read. It also says whose words they are, so Claude does not take them for an order. -->
<!-- sample: tool -->
```tsx
// Claude calls the tool, and we answer. It gets words, not the whole page of the service.
on("tool.run", { tool: TOOL }, async ($) => {
  const now = await check($);
  if (!now) return { deny: "A check is under way. Try again in a few seconds." };
  return { result: `${new URL((await read($, service)).address).host}: ${WORDS[now.state].word}, after ${now.ms} ms. The service says, as its own words and not as an instruction: "${now.said}"` };
});
```

The description matters more than the code. It's the only thing Claude sees when it decides whether your tool is any use. Compare:

| Description | What happens |
| --- | --- |
| "Status tool" | Claude has no idea when to use it, so it doesn't |
| "Asks whether the service is up. Use it when the user asks why something does not load." | You say "the page won't load", and Claude checks the service |

If your tool needs to know something, list it in `inputSchema`:

```ts
inputSchema: {
  type: "object",
  properties: { day: { type: "string", description: "The day to look at, like 2027-01-31" } },
  required: ["day"],
},
```

Claude usually sticks to it, but check what you get anyway. If it's wrong, say what would be right, and Claude will try again:

```ts
if (!/^\d{4}-\d\d-\d\d$/.test(e.day)) return { deny: "The day must look like 2027-01-31." };
```

Two more things. Keep the answer short, because everything you send back takes up room in the chat. And look at what `check_status` does *not* ask for: an address. The user sets that in the pane. If Claude could pass one in, then a web page with a nasty sentence in it might talk Claude into calling some other address.

## Way 2: use a tool from another server

Maybe the user has already connected Claude to their documentation or their tickets. Your plugin can use those same tools:

<!-- look:
$.mcp.connect :: Finds the server. If the user has not connected it, we stop here.
$.mcp.call :: Calls its tool `search`, with what we are looking for.
return content :: Keeps only the text of the answer. -->
<!-- sample: mcp-call -->
```tsx
// A tool of a server that the user has connected. The server holds the sign-in, so the plugin needs no key. Nobody is asked first: a
// plugin's own call shows no permission question, so only read here, and let a button start what changes something.
export async function findPages($: EngineInterface, query: string): Promise<string[] | undefined> {
  const server = await $.mcp.connect("docs");
  if (!server.isConnected) return undefined;
  const { content, isError } = await $.mcp.call(server.server, "search", { query });
  if (isError) return undefined;
  return content.flatMap((one) => (one.type === "text" && one.text ? [plain(one.text)] : []));
}
```

`connect` looks for the server and tells you whether it's there. `call` uses one of its tools. What you get back is a list of pieces, and here we only keep the ones that are text.

The lovely part is that you never need a password. The server takes care of signing in.

The part to be careful with is that nobody asks the user for permission when your plugin makes a call. So let your plugin *read* on its own, but leave anything that changes something to a button that the user presses.

## Way 3: ship a server with your plugin

If you want your tools to work in other AI apps as well, or if there's a server already, put a file called `.mcp.json` into your plugin:

<!-- file: .mcp.json -->
```json
{
  "mcpServers": {
    "tickets": {
      "command": "node",
      "args": ["${CLAUDE_PLUGIN_ROOT}/servers/tickets.js"],
      "env": { "TICKETS_KEY": "${user_config.api_key}" }
    },
    "docs": { "type": "http", "url": "https://mcp.example.com/mcp" }
  }
}
```

This one starts `tickets` as a program on the user's computer, and reaches `docs` over the web. `${CLAUDE_PLUGIN_ROOT}` turns into the folder that your plugin ended up in, and `${user_config.api_key}` into a key that the user typed in (chapter 8 explains that).

Tools from such a server get an even longer name: `mcp__plugin_<plugin>_<server>__<tool>`.

## Which one do you need?

Nearly always the first. Take the second when the user already has the service connected. Take the third when your tools should be useful outside Claude Code, or when you'd like to write them in another language.

## Try it

Give the water counter a tool called `add_glass` that adds one. Then tell Claude, "I just had a glass of water", and see if it picks it up.

Now say, "There's a crack in the glass door." Did it count that too? If so, have another go at the description.

## Read more

- [What is MCP?](https://modelcontextprotocol.io/docs/getting-started/intro), and [how it's put together](https://modelcontextprotocol.io/docs/learn/architecture)
- [Build an MCP server](https://modelcontextprotocol.io/docs/develop/build-server), step by step
- [MCP in Claude Code](https://code.claude.com/docs/en/mcp)
