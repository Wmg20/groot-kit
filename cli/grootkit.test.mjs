import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("grootkit.mjs", import.meta.url));
function place(t) {
  const at = mkdtempSync(join(tmpdir(), "grootkit-"));
  t.after(() => rmSync(at, { recursive: true, force: true }));
  const run = (...args) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [CLI, ...args], { cwd: at, encoding: "utf8" });
    return { status, said: stdout + stderr };
  };
  return { at, run, file: (path) => join(at, path), text: (path) => readFileSync(join(at, path), "utf8") };
}
// As if an older kit had been put there.
function age({ file, text }, change = () => {}) {
  const record = JSON.parse(text("my-plugin/kit/.grootkit.json"));
  record.version = "0.1.0";
  change(record);
  writeFileSync(file("my-plugin/kit/.grootkit.json"), JSON.stringify(record));
}

test("create makes a whole plugin, with its name filled in everywhere", (t) => {
  const { at, run, text, file } = place(t);
  const { status, said } = run("create", "my-plugin");
  assert.equal(status, 0, said);
  assert.deepEqual(readdirSync(at), ["my-plugin"]);
  assert.equal(JSON.parse(text("my-plugin/.claude-plugin/plugin.json")).name, "my-plugin");
  for (const path of [".gitignore", "README.md", "tsconfig.json", "pane.test.ts", "types/index.d.ts", "hooks/hooks.json", "hooks/register.tsx", "kit/index.ts", "kit/LICENSE", "sounds/hop.wav"]) assert.ok(existsSync(file(`my-plugin/${path}`)), path);
  for (const path of ["README.md", "pane.test.ts", "types/index.d.ts", "hooks/register.tsx"]) assert.doesNotMatch(text(`my-plugin/${path}`), /\{\{[A-Z]+\}\}/, path);
  assert.match(text("my-plugin/hooks/register.tsx"), /title: "My plugin"/);
  assert.equal(existsSync(file("my-plugin/kit/demo.tsx")), false);
});
test("create refuses a bad name, and leaves what is there alone", (t) => {
  const { at, run, text, file } = place(t);
  for (const name of ["My-Plugin", "../out", "a b", "-x", "a--b", "1st", "", "a/b", "."]) assert.equal(run("create", name).status, 1, name);
  assert.equal(run("create").status, 1);
  assert.match(run("create", "my", "plugin").said, /my-plugin/);
  assert.deepEqual(readdirSync(at), []);
  mkdirSync(file("taken"));
  writeFileSync(file("taken/mine.txt"), "mine");
  assert.match(run("create", "taken").said, /already/);
  assert.deepEqual(readdirSync(file("taken")), ["mine.txt"]);
  assert.equal(text("taken/mine.txt"), "mine");
});
test("update brings new files, takes old ones away, and touches nothing else", (t) => {
  const here = place(t);
  const { run, file, text } = here;
  run("create", "my-plugin");
  assert.match(run("update", "my-plugin").said, /up to date/);
  const good = text("my-plugin/kit/tokens.ts");
  writeFileSync(file("my-plugin/hooks/register.tsx"), "mine");
  writeFileSync(file("my-plugin/kit/own.ts"), "mine");
  writeFileSync(file("my-plugin/kit/tokens.ts"), "old");
  writeFileSync(file("my-plugin/kit/left.ts"), "old");
  rmSync(file("my-plugin/sounds/hop.wav"));
  const OLD = "73cf57a0d8ee7f39b4b9c5d2ee19e2b41f3ffbd50f7a8b6f1b1c8a8a8a8a8a8a";
  age(here, (record) => { record.files["kit/tokens.ts"] = record.files["kit/left.ts"] = OLD; });
  // Their prints do not fit: to grootkit both were changed by the owner.
  assert.match(run("update", "my-plugin").said, /kit\/tokens\.ts\n  kit\/left\.ts/);
  assert.equal(text("my-plugin/kit/tokens.ts"), "old");
  const done = run("update", "my-plugin", "--force");
  assert.equal(done.status, 0, done.said);
  assert.equal(text("my-plugin/kit/tokens.ts"), good);
  assert.equal(text("my-plugin/kit/tokens.ts.old"), "old");
  assert.equal(existsSync(file("my-plugin/kit/left.ts")), false);
  assert.ok(existsSync(file("my-plugin/sounds/hop.wav")));
  assert.equal(text("my-plugin/kit/own.ts"), "mine");
  assert.equal(text("my-plugin/hooks/register.tsx"), "mine");
  assert.match(run("update", "my-plugin").said, /up to date/);
});
test("update replaces an untouched older file without asking", async (t) => {
  const here = place(t);
  const { createHash } = await import("node:crypto");
  const { run, file, text } = here;
  run("create", "my-plugin");
  writeFileSync(file("my-plugin/kit/tokens.ts"), "older kit");
  age(here, (record) => { record.files["kit/tokens.ts"] = createHash("sha256").update("older kit").digest("hex"); });
  const done = run("update", "my-plugin");
  assert.equal(done.status, 0, done.said);
  assert.notEqual(text("my-plugin/kit/tokens.ts"), "older kit");
  assert.equal(existsSync(file("my-plugin/kit/tokens.ts.old")), false);
});
test("update never loses a kept copy, and never leaves the plugin", (t) => {
  const here = place(t);
  const { run, file, text } = here;
  run("create", "my-plugin");
  writeFileSync(file("my-plugin/kit/tokens.ts"), "second");
  writeFileSync(file("my-plugin/kit/tokens.ts.old"), "first");
  assert.match(run("update", "my-plugin", "--force").said, /would be lost/);
  assert.equal(text("my-plugin/kit/tokens.ts"), "second");
  rmSync(file("my-plugin/kit/tokens.ts.old"));
  writeFileSync(file("precious.txt"), "mine");
  age(here, (record) => { record.files["kit/../../precious.txt"] = record.files["../precious.txt"] = record.files["kit/.."] = "x"; });
  assert.equal(run("update", "my-plugin", "--force").status, 0);
  assert.equal(text("precious.txt"), "mine");
  rmSync(file("my-plugin/kit/looks.ts"));
  symlinkSync(file("precious.txt"), file("my-plugin/kit/looks.ts"));
  assert.match(run("update", "my-plugin", "--force").said, /is a link/);
  assert.equal(text("precious.txt"), "mine");
});
test("update says why it can't", (t) => {
  const here = place(t);
  const { run, file } = here;
  assert.match(run("update").said, /has no kit/);
  run("create", "my-plugin");
  age(here, (record) => { record.version = "99.0.0"; });
  assert.match(run("update", "my-plugin").said, /newer than this grootkit/);
  writeFileSync(file("my-plugin/kit/.grootkit.json"), "{");
  const { status, said } = run("update", "my-plugin");
  assert.equal(status, 1);
  assert.match(said, /can't be read/);
});
test("the version is the same everywhere, and the changelog begins with it", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const { version } = JSON.parse(read("package.json"));
  assert.equal(JSON.parse(read(".claude-plugin/plugin.json")).version, version);
  assert.equal(/^## (\S+)/m.exec(read("CHANGELOG.md"))?.[1], version);
});
test("help, version, and what it does not know", (t) => {
  const { run } = place(t);
  for (const args of [[], ["help"], ["--help"], ["create", "--help"]]) assert.match(run(...args).said, /grootkit create <name>/);
  assert.match(run("version").said, /^\d+\.\d+\.\d+\n$/);
  assert.equal(run("crate", "x").status, 1);
  assert.equal(run("create", "my-plugin", "--force").status, 1);
  assert.match(run("update", "--yes").said, /doesn't know --yes/);
});
