import { atom, read, update } from "claude-code";
import type { EngineInterface, Register } from "claude-code";
import { ACTIVITY, createKit, lookOf, paneWidth, play } from "../kit";
import type { View } from "../types";

const PANE = "{{NAME}}";
// Try another: "classic", "calm", "earth", "night", "paper", "terminal". All twelve are in kit/looks.ts.
const LOOK = "airy";

// Whoever reads this while drawing is drawn again when it changes.
const view = atom({ plugin: "{{NAME}}", key: "view" } as const, { mood: ACTIVITY.idle, presses: 0, hasSound: false } as View);

const change = ($: EngineInterface, part: Partial<View>) => update($, view, (was) => ({ ...was, ...part }));

const SAYS: Record<View["mood"], string> = {
  sleep: "Nothing to do",
  think: "Claude is at work",
  done: "Claude is done",
  alarm: "Something went wrong",
};

export const register: Register = (on) => {
  // A chat starts: make the command known, and get what was saved last time.
  on("session.start", async ($, e, next) => {
    await $.command.register({ name: "{{NAME}}", description: "Open {{TITLE}}" });
    const presses = await $.store.get("presses");
    const hasSound = await $.store.get("hasSound");
    await change($, { mood: ACTIVITY.idle, presses: typeof presses === "number" ? presses : 0, hasSound: hasSound === true });
    return next(e);
  });

  on("command.run", { command: "{{NAME}}" }, async ($) => {
    const opened = await $.ui.open({ id: PANE, title: "{{TITLE}}", backgroundColor: lookOf(LOOK).back });
    return { text: opened.isPlaced ? "{{TITLE}} is open." : `It could not be shown here: ${opened.reason}` };
  });

  // The bot follows Claude. An agent in the background has turns of its own: those don't count.
  on("turn.start", async ($, e, next) => {
    if (!e.agentId) await change($, { mood: ACTIVITY.thinking });
    return next(e);
  });
  on("turn.complete", async ($, e, next) => {
    // You can stop Claude, and a turn can fail: neither is "done".
    const mood = e.reason === "answer" ? ACTIVITY.finished : e.reason === "aborted" ? ACTIVITY.idle : ACTIVITY.failed;
    if (!e.agentId) await change($, { mood });
    return next(e);
  });

  // The pane. This is the part to change first.
  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e, next) => {
    // The kit draws pictures, and the terminal has none.
    if (e.surface === "terminal") return next(e);
    const isInline = e.props.placement === "inline";
    const kit = createKit($.ui.resolve(e), lookOf(LOOK), paneWidth(e.props.bodyColumns, isInline));
    const { mood, presses, hasSound } = await read($, view);

    const press = async () => {
      await change($, { presses: presses + 1 });
      if (hasSound) play($, "hop");
      await $.store.set("presses", presses + 1);
    };
    const flip = async () => {
      await change($, { hasSound: !hasSound });
      await $.store.set("hasSound", !hasSound);
    };

    return kit.sheet(
      [
        kit.strip({ title: "{{TITLE}}", mood, head: SAYS[mood], line: presses === 1 ? "1 press so far" : `${presses} presses so far` }),
        kit.button("press", "Press me", press),
        kit.section("Settings", kit.setting("sound", "Sounds", hasSound, flip)),
      ],
      isInline,
    );
  });
};
