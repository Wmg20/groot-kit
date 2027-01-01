#!/usr/bin/env node
// Starts a Claude Code plugin with the Groot kit in it, and brings a newer kit into one. It only copies files: it asks the web for
// nothing, and needs no other package.
import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(HERE);
const VERSION = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
// What was copied, with a print of each file, so that `update` can tell what its owner has changed since.
const RECORD = "kit/.grootkit.json";
// How people start this. When the package is on npm, this can be "npx grootkit@latest".
const RUN = "npx github:Wmg20/groot-kit";

const HELP = `grootkit ${VERSION}: start a Claude Code plugin with a pane of its own

  grootkit create <name>      make a new plugin in a folder of that name
  grootkit update [folder]    bring this version of the kit into a plugin
  grootkit help               show this
  grootkit version            show the version

  --force    with update: replace kit files that you changed too. Yours are kept beside them, as <file>.old

Start it with: ${RUN} <command>
The guide: https://wmg20.github.io/groot-kit/learn.html`;

class Stop extends Error {}
const stop = (why) => { throw new Stop(why); };
const printOf = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

// The files that go into a plugin: the kit without its sample pane, its sounds, and the licence, which must go with them.
const listed = (folder) =>
  readdirSync(join(ROOT, folder), { withFileTypes: true })
    .filter((one) => one.isFile() && !one.name.startsWith(".") && one.name !== "demo.tsx")
    .map((one) => `${folder}/${one.name}`);
const sources = () => ({ ...Object.fromEntries([...listed("kit"), ...listed("sounds")].map((path) => [path, join(ROOT, path)])), "kit/LICENSE": join(ROOT, "LICENSE") });
function copy(files, to) {
  for (const [path, from] of Object.entries(files)) {
    mkdirSync(dirname(join(to, path)), { recursive: true });
    cpSync(from, join(to, path));
  }
}
const record = (files, to) =>
  writeFileSync(join(to, RECORD), `${JSON.stringify({ version: VERSION, files: Object.fromEntries(Object.entries(files).map(([path, from]) => [path, printOf(from)])) }, null, 2)}\n`);

function create(name) {
  if (!name) stop("Give your plugin a name: grootkit create my-plugin");
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name) || name.length > 50)
    stop(`"${name}" can't be a plugin's name. Use small letters, digits and single hyphens, and begin with a letter: my-plugin`);
  const to = resolve(name);
  if (existsSync(to)) stop(`There is a "${name}" here already, and nothing was changed. Pick another name, or go to another folder.`);
  const words = name.split("-").join(" ");
  const fill = { NAME: name, TITLE: words[0].toUpperCase() + words.slice(1) };
  const template = join(HERE, "template");
  try {
    for (const entry of readdirSync(template)) {
      // "hooks__register.tsx.tpl" becomes "hooks/register.tsx"; a name that begins with "dot-" begins with a dot.
      const path = entry.replace(/\.tpl$/, "").split("__").map((part) => part.replace(/^dot-/, ".")).join("/");
      mkdirSync(dirname(join(to, path)), { recursive: true });
      writeFileSync(join(to, path), readFileSync(join(template, entry), "utf8").replace(/\{\{(\w+)\}\}/g, (_, key) => fill[key]));
    }
    const files = sources();
    copy(files, to);
    record(files, to);
  } catch (error) {
    // The folder was not there before, so all that is in it is ours.
    rmSync(to, { recursive: true, force: true });
    throw error;
  }
  console.log(`Made ${name}/

Next:
  1. Start Claude Code with it:  claude --plugin-dir ${name}
  2. In VS Code or the desktop app, type:  /${name}

Then open ${name}/hooks/register.tsx and change what it draws.
The guide: https://wmg20.github.io/groot-kit/learn.html`);
}

function update(folder = ".", isForced) {
  const to = resolve(folder);
  if (!existsSync(join(to, RECORD))) stop(`${folder === "." ? "This folder" : `"${folder}"`} has no kit that grootkit put there (${RECORD} is missing).`);
  let was;
  try {
    was = JSON.parse(readFileSync(join(to, RECORD), "utf8"));
  } catch {
    was = undefined;
  }
  if (!was || typeof was.version !== "string" || typeof was.files !== "object" || was.files === null) stop(`${RECORD} can't be read, so grootkit can't tell which files you changed.`);
  const number = (said) => said.split(".").map(Number);
  const [now, before] = [number(VERSION), number(was.version)];
  const step = [0, 1, 2].map((k) => now[k] - before[k]).find((one) => one !== 0) ?? 0;
  if (step < 0) stop(`This plugin has kit ${was.version}, which is newer than this grootkit (${VERSION}). Get the newest one: ${RUN} update`);
  const files = sources();
  // Only names that the kit could have put there itself: the record is a file that anybody may have edited.
  const old = Object.keys(was.files).filter((path) => /^(kit|sounds)\/[\w.-]+$/.test(path) && !/\/\.+$/.test(path));
  const isThere = (path) => lstatSync(join(to, path), { throwIfNoEntry: false }) !== undefined;
  for (const path of ["kit", "sounds", ...new Set([...old, ...Object.keys(files)])])
    if (lstatSync(join(to, path), { throwIfNoEntry: false })?.isSymbolicLink()) stop(`${path} is a link to somewhere else, so nothing was changed.`);
  const gone = old.filter((path) => !(path in files) && isThere(path));
  // Changed by its owner, or theirs from the start, and not what the new kit has anyway.
  const changed = [...Object.keys(files), ...gone].filter((path) => isThere(path) && printOf(join(to, path)) !== was.files[path] && !(path in files && printOf(join(to, path)) === printOf(files[path])));
  if (changed.length && !isForced)
    stop(`You changed ${changed.length === 1 ? "this file" : "these files"} of the kit, so nothing was updated:\n${changed.map((path) => `  ${path}`).join("\n")}\nTo go on, run it again with --force. Your versions are kept beside the new ones, as <file>.old`);
  const taken = changed.filter((path) => isThere(`${path}.old`));
  if (taken.length) stop(`There is an older copy already, and it would be lost:\n${taken.map((path) => `  ${path}.old`).join("\n")}\nMove it away first. Nothing was changed.`);
  const fresh = Object.keys(files).filter((path) => !isThere(path) || printOf(join(to, path)) !== printOf(files[path]));
  if (step === 0 && !fresh.length && !gone.length) return console.log(`The kit is up to date (${VERSION}).`);
  for (const path of changed) renameSync(join(to, path), join(to, `${path}.old`));
  for (const path of gone) rmSync(join(to, path), { force: true });
  copy(files, to);
  record(files, to);
  console.log(`Kit ${was.version} -> ${VERSION}: ${fresh.length} ${fresh.length === 1 ? "file" : "files"} new or changed, ${gone.length} removed.${changed.length ? `\nYour own versions:\n${changed.map((path) => `  ${path}.old`).join("\n")}` : ""}
What is new: https://github.com/Wmg20/groot-kit/blob/main/CHANGELOG.md
Now check your plugin: claude plugin test ${relative(process.cwd(), to) || "."}`);
}

const args = process.argv.slice(2);
const flags = args.filter((one) => one.startsWith("-"));
const [command, target, ...rest] = args.filter((one) => !one.startsWith("-"));
try {
  if (flags.some((one) => one === "--help" || one === "-h") || command === "help" || args.length === 0) console.log(HELP);
  else if (flags.some((one) => one === "--version" || one === "-v") || command === "version") console.log(VERSION);
  else {
    const strange = flags.find((one) => one !== "--force" || command !== "update");
    if (strange) stop(`${basename(process.argv[1], ".mjs")} ${command ?? ""} doesn't know ${strange}.`.replace("  ", " "));
    if (rest.length) stop(`One name at a time, please. A name has no spaces: ${[target, ...rest].join("-").toLowerCase()}`);
    if (command === "create") create(target);
    else if (command === "update") update(target, flags.includes("--force"));
    else stop(`There is no "${command}". Try: grootkit help`);
  }
} catch (error) {
  // What went wrong in words, and not as a trace, also when the disk says no.
  console.error(error instanceof Stop || error?.code ? error.message : error);
  process.exitCode = 1;
}
