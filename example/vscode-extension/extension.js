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
