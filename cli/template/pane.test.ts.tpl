import { expect, test, type TestBody } from "claude-code/testing";

type Hands = Parameters<TestBody>;

// Starts the plugin with something saved, and opens its pane.
async function open($: Hands[0], on: Hands[1], store: Record<string, unknown>) {
  // Nothing real is beneath a test: we answer what the plugin asks for.
  on("store.get", (_, e) => ({ value: store[e.key] }) as never);
  on("store.set", (_, e) => { store[e.key] = e.value; return { value: undefined } as never; });
  on("command.register", (_, e) => ({ value: { command: e.name } }) as never);
  on("session.start", (_, e) => ({ cwd: e.cwd }) as never);
  await $.session.start({ cwd: "/", surface: "vscode", isInteractive: true });

  const ui = await $.ui.mount({
    plugin: "{{NAME}}", component: "Pane", requestId: "{{NAME}}", surface: "vscode",
    props: { title: "{{TITLE}}", isFocused: false, bodyColumns: 40, placement: "dock", scroll: { offset: 0, bodyRows: 20 }, view: {} },
  } as never);
  const says = async () => JSON.stringify(await ui.find({ type: "Svg" }));
  return { ui, says };
}

test("a press is counted and saved", async ($, on) => {
  const store = { presses: 2 };
  const { ui, says } = await open($, on, store);
  expect(await says()).toContain("2 presses so far");
  await ui.press({ key: "press" });
  expect(store.presses).toBe(3);
  expect(await says()).toContain("3 presses so far");
});

test("the bot follows Claude, and not its agents", async ($, on) => {
  on("turn.start", (_, e) => ({ turnId: e.turnId }) as never);
  on("turn.complete", (_, e) => ({ text: e.answer }) as never);
  const { says } = await open($, on, {});
  const start = (agentId?: string) => $.turn.start({ text: "Hello", turnId: "1", agentId } as never);
  const end = (reason: string) => $.turn.complete({ answer: "", durationMs: 1, isAborted: reason === "aborted", turnId: "1", reason } as never);

  await start("an-agent");
  expect(await says()).toContain("Nothing to do");
  await start();
  expect(await says()).toContain("Claude is at work");
  await end("answer");
  expect(await says()).toContain("Claude is done");
  await end("error");
  expect(await says()).toContain("Something went wrong");
  await end("aborted");
  expect(await says()).toContain("Nothing to do");
});
