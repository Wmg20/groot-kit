// guide: water-top
import { atom, read, update } from "claude-code";
import type { Register } from "claude-code";

const PANE = "water";
const glasses = atom({ plugin: "water-counter", key: "glasses" } as const, 0);
// guide: end

export const register: Register = (on) => {
  // guide: water-start
  on("session.start", async ($, e, next) => {
    await $.command.register({ name: "water", description: "Count the glasses of water you drank" });
    const saved = await $.store.get("glasses");
    await update($, glasses, () => (typeof saved === "number" ? saved : 0));
    await $.tool.register({
      name: "glasses",
      description: "Says how many glasses of water the user has counted. Use it when they ask about their water.",
      inputSchema: { type: "object", properties: {} },
    });
    return next(e);
  });
  // guide: end

  // guide: water-command
  on("command.run", { command: "water" }, async ($) => {
    const opened = await $.ui.open({ id: PANE, title: "Water" });
    return { text: opened.isPlaced ? "The water counter is open." : `It could not be shown here: ${opened.reason}` };
  });
  // guide: end

  // guide: water-pane
  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e);
    const count = await read($, glasses);

    const change = async (to: number) => {
      await update($, glasses, () => to);
      await $.store.set("glasses", to);
    };

    return (
      <Box flexDirection="column" gap={1}>
        <Text bold>{count === 1 ? "1 glass" : `${count} glasses`}</Text>
        <Box gap={1}>
          <Button key="more" label="One more" onPress={() => change(count + 1)} />
          <Button key="again" label="Start again" onPress={() => change(0)} />
        </Box>
      </Box>
    );
  });
  // guide: end

  // guide: water-tool
  on("tool.run", { tool: "mcp__water-counter__glasses" }, async ($) => {
    return { result: `The user has counted ${await read($, glasses)} glasses of water.` };
  });
  // guide: end
};
