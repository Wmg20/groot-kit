import type { Register } from "claude-code";

export const register: Register = (on) => {
  on("session.start", async ($, e, next) => {
    await $.command.register({ name: "water", description: "Count the glasses of water you drank" });
    return next(e);
  });

  on("command.run", { command: "water" }, async () => {
    return { text: "Hello from my first plugin!" };
  });
};
