# A VS Code extension

**You will learn:** how an extension for VS Code is made, by building the smallest one that has its own page. You'll want this when your idea is about the editor: the file that's open, the cursor, the menus.

## Two halves that send each other notes

An extension comes in two halves, and they can't see each other.

One half, `extension.js`, knows the editor and your files, but it can't draw. The other half is a web page inside VS Code, called a **webview**. It can draw whatever it likes, but it can't see your files.

So they write to each other. In our example, the page has a button, and pressing it goes like this:

<!-- picture: halves -->

It seems like a lot of trouble for a small number. But a page may show things that came from who knows where, and this way none of it can get at your files.

## The manifest

Every extension has a `package.json` that tells VS Code what's in it:

<!-- sample: manifest -->
```json
{
  "name": "hello-pane",
  "displayName": "Hello pane",
  "publisher": "your-name",
  "version": "0.0.1",
  "private": true,
  "engines": { "vscode": "^1.74.0" },
  "main": "./extension.js",
  "contributes": {
    "commands": [{ "command": "helloPane.open", "title": "Hello pane: Open" }]
  }
}
```

`main` is the file with the code. `contributes.commands` adds a command to the command palette, which is the list you get with Cmd, Shift and P. `engines.vscode` is the oldest version of VS Code it works with.

## The code

<!-- look:
registerCommand :: Adds the command "Hello pane: Open".
createWebviewPanel :: Opens an empty page beside your code.
onDidReceiveMessage :: Listens to what the page says.
postMessage :: Answers it, with the number of open files.
Content-Security-Policy :: Allows only our own script on the page. -->
<!-- sample: extension -->
```js
// The smallest VS Code extension with a page of its own. Open this folder in VS Code and press F5: a second window starts with it on.
// Then run "Hello pane: Open" from the command palette.
const vscode = require("vscode");
const { randomUUID } = require("node:crypto");

exports.activate = (context) => {
  const open = vscode.commands.registerCommand("helloPane.open", () => {
    const panel = vscode.window.createWebviewPanel("helloPane", "Hello", vscode.ViewColumn.Beside, { enableScripts: true });
    panel.webview.html = pageOf(randomUUID());
    // From the page to the extension, and back.
    panel.webview.onDidReceiveMessage((message) => {
      if (message.type === "count") panel.webview.postMessage({ type: "files", count: vscode.workspace.textDocuments.length });
    }, undefined, context.subscriptions);
  });
  context.subscriptions.push(open);
};

// Only the script with this page's own mark may run, and nothing is loaded from elsewhere.
const pageOf = (nonce) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'">
<style nonce="${nonce}">body{color:var(--vscode-foreground);font-family:var(--vscode-font-family)}</style>
</head>
<body>
<button id="count">Count open files</button> <span id="said"></span>
<script nonce="${nonce}">
const editor = acquireVsCodeApi();
document.getElementById("count").onclick = () => editor.postMessage({ type: "count" });
addEventListener("message", ({ data }) => {
  if (data.type === "files") document.getElementById("said").textContent = data.count + " open";
});
</script>
</body>
</html>`;
```

`activate` is called when somebody first uses the extension. It plays the same part as `register` in a Claude Code plugin.

In there, `registerCommand` says what our command does: open a panel beside the editor and fill it with a page. That page is the long piece of text at the bottom.

Then come the notes. `onDidReceiveMessage` is where the extension reads what the page wrote, and `postMessage` sends something back. On the page's side, `acquireVsCodeApi()` gives you the pen and paper.

The line with `Content-Security-Policy` is the lock on the door. It tells the page to load nothing from elsewhere, and to run only the script that carries today's secret word, the `nonce`.

And `var(--vscode-foreground)` is the text colour of whatever theme the user has, so the page doesn't stick out.

## Run it

Open the folder [example/vscode-extension](../example/vscode-extension/) in VS Code and press F5. A second window opens, and that one has the extension in it. Press Cmd, Shift and P there, and type "Hello pane".

## Keys, and giving it to others

If you need a key, put it in `context.secrets` and not in the settings. And if you want to hand your extension to someone, `vsce package` packs it into a single file that they can install.

## What about Claude?

An extension can't see what goes on in a Claude chat. If your idea needs both the chat and the editor, build one of each and let them share a file. The plugin writes what Claude is doing, and the extension reads it. That's a perfectly good solution, even if it doesn't sound clever.

## Try it

Add a second button that shows the name of the file you have open. The extension can find it out with:

```js
vscode.window.activeTextEditor?.document.fileName
```

You'll need a new note in each direction.

## Read more

- [Your first extension](https://code.visualstudio.com/api/get-started/your-first-extension)
- [Webviews](https://code.visualstudio.com/api/extension-guides/webview)
- [The whole API](https://code.visualstudio.com/api/references/vscode-api), and [when an extension starts](https://code.visualstudio.com/api/references/activation-events)
- [Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension). The rules for signing in are changing in January 2027, so go by this page and not by an older article
- [Claude Code in VS Code](https://code.claude.com/docs/en/vs-code)
