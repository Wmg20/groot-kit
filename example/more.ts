import type { EngineInterface, PluginOptions } from "claude-code";
import { plain } from "./check";

// Two more ways to get data, for the guide in learn/. The example does not use them, but they are type-checked with it.

// guide: key
export type Answer = { state: "ok"; titles: string[] } | { state: "no-key" | "refused" | "busy" | "failed" };

// An API with a key. `options` is what `register(on, options)` was given: the fields of `userConfig` in plugin.json.
export async function openIssues($: EngineInterface, options: PluginOptions): Promise<Answer> {
  const key = options.api_key;
  if (typeof key !== "string" || !key) return { state: "no-key" };
  try {
    const { ok, status, text } = await $.http.fetch("https://api.example.com/v1/issues?state=open", {
      // In a header, never in the address: addresses end up in logs.
      headers: { authorization: `Bearer ${key}`, accept: "application/json" },
      timeoutMs: 10_000,
      // A redirect could carry the key to another host.
      redirect: "manual",
    });
    if (status === 401 || status === 403) return { state: "refused" };
    if (status === 429) return { state: "busy" };
    const found: unknown = ok ? JSON.parse(text) : undefined;
    if (!Array.isArray(found)) return { state: "failed" };
    return { state: "ok", titles: found.slice(0, 50).map((one) => plain((one as { title?: unknown } | null)?.title)).filter(Boolean) };
  } catch {
    return { state: "failed" };
  }
}
// guide: end

// guide: mcp-call
// A tool of a server that the user has connected. The server holds the sign-in, so the plugin needs no key. Nobody is asked first: a
// plugin's own call shows no permission question, so only read here, and let a button start what changes something.
export async function findPages($: EngineInterface, query: string): Promise<string[] | undefined> {
  const server = await $.mcp.connect("docs");
  if (!server.isConnected) return undefined;
  const { content, isError } = await $.mcp.call(server.server, "search", { query });
  if (isError) return undefined;
  return content.flatMap((one) => (one.type === "text" && one.text ? [plain(one.text)] : []));
}
// guide: end
