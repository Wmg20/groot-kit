// Makes the clips in ../sounds from the kit's own voice, so that none is a recording of anybody's. Needed after a change in kit/voices.ts:
// bun preview/clips.mjs
import { fileURLToPath } from "node:url";
import { sayingOf, SOUNDS } from "../kit";
for (const [mood, { asset }] of Object.entries(SOUNDS)) {
  if (!asset) continue;
  const bytes = Buffer.from(sayingOf({ shape: "classic" }, { mood }).base64, "base64");
  await Bun.write(fileURLToPath(new URL(`../${asset}`, import.meta.url)), bytes);
  console.log(mood, asset, `${Math.ceil((bytes.length - 44) / 2 / 22.05)} ms`);
}
