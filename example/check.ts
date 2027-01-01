import type { HttpResponse } from "claude-code";

// The half of the example that needs no Claude Code: it turns what a service answered into what the pane shows. Everything here is plain
// data in and out, so that a test can try every kind of answer without a network.

export type Check = { at: number; ms: number; state: "up" | "trouble" | "failed"; said: string };
export type Service = { address: string; checks: Check[] };

// A public address that needs no key. Many services have such a page, at the same path.
export const FIRST: Service = { address: "https://www.githubstatus.com/api/v2/status.json", checks: [] };
export const KEPT = 24;

// What others wrote is shown as plain words, cut to length: no line breaks, no control signs, nothing that could pass for a command.
export const plain = (value: unknown, most = 120): string => {
  const said = typeof value === "string" ? value.replace(/[\s\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, " ").trim() : "";
  return said.length > most ? `${said.slice(0, most - 1)}…` : said;
};

// Undefined when it is fine; else what to do about it.
export function wrongWith(address: string): string | undefined {
  let url: URL;
  try {
    url = new URL(address.trim());
  } catch {
    return "Write a whole address, such as https://example.com/status.json";
  }
  if (url.protocol !== "https:") return "It must begin with https://";
  // A key in an address ends up in logs and in the store.
  if (url.username || url.password || url.search) return "Leave out names, keys and anything after a question mark";
  return undefined;
}

// An answer can be good, bad, or not what we think it is. Each has words of its own; none is taken for "up" unless it says so.
export function readAnswer({ ok, status, text }: Pick<HttpResponse, "ok" | "status" | "text">): Pick<Check, "state" | "said"> {
  if (!ok) return { state: "failed", said: `It answered ${status}` };
  try {
    const found = (JSON.parse(text) as { status?: { indicator?: unknown; description?: unknown } } | null)?.status;
    if (typeof found?.indicator !== "string") return { state: "failed", said: "It answered, but not with a status" };
    return { state: found.indicator === "none" ? "up" : "trouble", said: plain(found.description) || "It gave no words" };
  } catch {
    return { state: "failed", said: "It answered with something that is not JSON" };
  }
}

// The store keeps what an older version of the plugin wrote, and anything can be in it.
export function serviceOf(saved: unknown): Service {
  const one = saved as Partial<Service> | null | undefined;
  if (typeof one?.address !== "string" || wrongWith(one.address)) return FIRST;
  const isCheck = (each: Partial<Check> | null): each is Check => typeof each?.at === "number" && typeof each.ms === "number" && typeof each.said === "string" && ["up", "trouble", "failed"].includes(String(each.state));
  return { address: one.address, checks: (Array.isArray(one.checks) ? one.checks : []).filter(isCheck).slice(-KEPT) };
}

export const timeOf = (at: number): string => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
