import { atom, read, update } from "claude-code";
import type { EngineInterface, Register } from "claude-code";
import { createKit, LAB, lookOf, paneWidth, play, type Experiment, type Mood } from "../kit";
import { demo, DEMO, MOODS, type Demo } from "../kit/demo";
import { registerStatus, startStatus } from "../example/status";
import type { Shown } from "../types";

// The gallery: every component of the kit in a real pane. It is also the smallest plugin that uses the kit: copy it to start one.
const PANE = "groot-kit";
const shown = atom({ plugin: "groot-kit", key: "shown" } as const, DEMO as Shown);

function openPane($: EngineInterface, look: string) {
  // VS Code paints the pane's own ground when it opens, so a new look opens it again.
  return $.ui.open({ id: PANE, title: "Groot kit", backgroundColor: lookOf(look).back });
}

export const register: Register = (on) => {
  // The example that the guide in learn/ explains. Your own copy can do without it: take out this line and `startStatus` below.
  registerStatus(on);

  on("session.start", async ($, e, next) => {
    await $.command.register({ name: "groot-kit", description: "Show the Groot design system" });
    await startStatus($);
    return next(e);
  });

  on("command.run", { command: "groot-kit" }, async ($) => {
    const opened = await openPane($, (await read($, shown)).look);
    return { text: opened.isPlaced ? "Groot kit opened." : `The pane could not be shown here: ${opened.reason}` };
  });

  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e, next) => {
    // The terminal has no Svg element.
    if (e.surface === "terminal") return next(e);
    const saved = await read($, shown);
    const now: Demo = { ...saved, mood: MOODS.find((one) => one === saved.mood) ?? DEMO.mood, lab: (Object.keys(LAB) as Experiment[]).find((one) => one === saved.lab) };
    const isInline = e.props.placement === "inline";
    const kit = createKit($.ui.resolve(e), lookOf(now.look), paneWidth(e.props.bodyColumns, isInline), { isStill: now.isStill, style: LAB[now.lab ?? "standard"].style });
    const set = async (change: Partial<Demo>, sound?: Mood) => {
      await update($, shown, (was) => ({ ...was, ...change }));
      const after = { ...now, ...change };
      if (change.look) await openPane($, change.look);
      // A mood or a volume is pressed to be heard; any other press only clicks.
      if (sound && after.isOn) play($, sound, after.volume, sound !== "hop");
    };
    return kit.sheet(demo(kit, now, set), isInline);
  });
};
