import { expect, test } from "claude-code/testing";

test("a press counts a glass, saves it, and Claude can ask for it", async ($, on) => {
  const store: Record<string, unknown> = { glasses: 2 };
  const commands: string[] = [];
  // Nothing real is beneath a test: we answer what the plugin asks for.
  on("store.get", (_, e) => ({ value: store[e.key] }) as never);
  on("store.set", (_, e) => { store[e.key] = e.value; return { value: undefined } as never; });
  on("command.register", (_, e) => { commands.push(e.name); return { value: { command: e.name } } as never; });
  on("tool.register", (_, e) => ({ value: { tool: `mcp__water-counter__${e.name}` } }) as never);
  on("session.start", (_, e) => ({ cwd: e.cwd }) as never);
  await $.session.start({ cwd: "/", surface: "vscode", isInteractive: true });
  // Groot's own tests run this file as well, with Groot in this plugin's place: then there is nothing to test.
  if (!commands.includes("water")) return;

  const ui = await $.ui.mount({
    plugin: "water-counter", component: "Pane", requestId: "water", surface: "vscode",
    props: { title: "Water", isFocused: false, bodyColumns: 40, placement: "dock", scroll: { offset: 0, bodyRows: 20 }, view: {} },
  } as never);
  expect((await ui.find({ type: "Text", text: /glass/ }))?.text).toBe("2 glasses");

  await ui.press({ key: "more" });
  expect((await ui.find({ type: "Text", text: /glass/ }))?.text).toBe("3 glasses");
  expect(store.glasses).toBe(3);

  const told = await $.tool.run({ tool: "mcp__water-counter__glasses" } as never);
  expect(JSON.stringify(told)).toContain("3 glasses");
});
