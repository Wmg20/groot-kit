// Builds ../index.html and ../learn.html, two files that open without a server, and puts the examples' code into ../learn/*.md:
// bun preview/build.mjs
import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { bot, frame, lookOf } from "../kit";
import { linesOf } from "./colour.ts";
import { PARTS } from "./parts.ts";
import { groups, pictureNames, pictureOf, pieceOf } from "./pictures.ts";
// A bot that walks stands where the clock says. A build has one fixed time, so that the same files always give the same pages.
Date.now = () => 1_800_000_000_000;
const at = (path) => fileURLToPath(new URL(path, import.meta.url));

// The code that the guide shows is the example's own: the lines between "guide: name" and "guide: end", moved to the left edge.
const samples = {};
// The file that each piece of code is in, as the reader has it.
const FILES = { "first-step": "hooks/register.tsx", "water-test": "water.test.ts", extension: "extension.js", manifest: "package.json" };
for (const path of ["../example/status.tsx", "../example/more.ts", "../example/first-plugin/hooks/register.tsx"]) {
  const source = await Bun.file(at(path)).text();
  for (const [, name, body] of source.matchAll(/^ *\/\/ guide: (?!end)([\w-]+)\n([\s\S]*?)^ *\/\/ guide: end$/gm)) {
    const rows = body.trimEnd().split("\n");
    const edge = Math.min(...rows.filter((one) => one.trim()).map((one) => one.search(/\S/)));
    FILES[name] = path.includes("first-plugin") ? "hooks/register.tsx" : path.slice(3);
    samples[name] = rows.map((one) => one.slice(edge)).join("\n");
  }
}
const whole = async (path) => (await Bun.file(at(path)).text()).trimEnd();
samples.extension = await whole("../example/vscode-extension/extension.js");
samples.manifest = await whole("../example/vscode-extension/package.json");
samples["first-step"] = await whole("../example/first-step.tsx");
// Without the two lines that are there only because Groot's own tests run this file too.
samples["water-test"] = (await whole("../example/first-plugin/water.test.ts")).replace(/^ *\/\/ Groot's own tests[^\n]*\n[^\n]*\n/m, "");
samples.commands = `claude plugin validate <folder>   # is it put together well?
claude plugin test <folder>       # runs every *.test.ts
claude --plugin-dir <folder>      # a chat with the plugin in it`;
const sampleOf = (name) => samples[name] ?? (() => { throw new Error(`The guide asks for the sample "${name}", and no file has it`); })();

// Every component with its picture, its use and its call, from the page's own samples.
const components = groups.map(([title, about, names]) => `<!-- fold: ${title} (${names.length}) -->\n\n${about}\n\n` + names.map((name) => `**${name}.** ${pieceOf(name).use}\n\n<!-- picture: piece ${name} -->\n\n\`\`\`tsx\n${pieceOf(name).code}\n\`\`\``).join("\n\n") + "\n\n<!-- /fold -->").join("\n\n");

// The guide: each chapter gets its code, and then all of them become one page.
const files = (await readdir(at("../learn"))).filter((one) => one.endsWith(".md")).sort();
const slugOf = (file) => file.replace(/^\d+-|\.md$/g, "");
const esc = (said) => said.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const plain = (html) => html.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, "&");
const LANGUAGES = { ts: "TypeScript", tsx: "TypeScript", js: "JavaScript", json: "JSON", css: "CSS", sh: "Terminal", md: "Markdown", "": "Text" };
// A piece of code: its file or its language above it, and under it what the numbered lines do. `look` has one line for each of those:
// a part of the code, " :: ", and what to say of it, in the order of the code. One or two lines without a file are too little for a bar.
// Long code is folded, but not when it has notes: each must have its line in sight.
function codeBlock(file, code, { look, path, language }) {
  const rows = code.split("\n");
  const html = linesOf(code, language);
  const notes = (look?.trim().split("\n") ?? []).map((one) => one.trim().split(" :: "));
  let last = -1;
  notes.forEach(([part, said], k) => {
    const at = rows.findIndex((row, n) => n > last && row.includes(part));
    if (at < 0 || !said) throw new Error(`${file}: after line ${last + 1} no line of the code has "${part}", or it has no note`);
    html[at] = `<mark data-n="${k + 1}">${html[at]}</mark>`;
    last = at;
  });
  const inside = notes.length ? html.map((one) => (one.startsWith("<mark") ? one : `<span>${one || " "}</span>`)).join("") : html.join("\n");
  const isBare = !path && language !== "sh" && rows.length < 3;
  const kind = ["code", isBare && "bare", rows.length > 30 && !notes.length && "long"].filter(Boolean).join(" ");
  const copy = '<button type="button" data-copy>Copy</button>';
  const words = (said) => esc(said).replace(/`([^`]+)`/g, "<code>$1</code>");
  return `<div class="${kind}" data-rows="${rows.length}">${isBare ? copy : `<div class="head"><span>${path ?? LANGUAGES[language] ?? language}</span>${copy}</div>`}<pre${notes.length ? ' class="led"' : ""} tabindex="0"><code>${inside}</code></pre>${notes.length ? `<ol class="notes">${notes.map(([, said]) => `<li>${words(said)}</li>`).join("")}</ol>` : ""}</div>`;
}
const REPO = "https://github.com/Wmg20/groot-kit";
const chapters = [];
const pictures = [];
const shown = new Set();
for (const file of files) {
  const was = await Bun.file(at(`../learn/${file}`)).text();
  const text = was
    .replace(/(<!-- sample: ([\w-]+) -->\n```\w+\n)[\s\S]*?(```)/g, (_, head, name, foot) => `${head}${sampleOf(name)}\n${foot}`)
    .replace(/(<!-- components -->\n)[\s\S]*?(<!-- \/components -->)/, (_, head, foot) => `${head}\n${components}\n\n${foot}`);
  if (text !== was) await Bun.write(at(`../learn/${file}`), text);
  const slug = slugOf(file);
  const html = Bun.markdown.html(text, { headings: { ids: true } })
    .replace(/<!-- picture: (.+?) -->/g, (_, name) => { shown.add(name); pictures.push(pictureOf(name)); return `<!--@${pictures.length - 1}-->`; })
    .replace(/<!-- fold: (.+?) -->/g, "<details><summary>$1</summary>").replace(/<!-- \/fold -->/g, "</details>")
    // Of the code under them: what to look at, and the file it is in.
    .replace(/<!-- look:\s([\s\S]+?) -->\n?/g, (_, what) => `<!--@look ${what}-->`)
    .replace(/<!-- sample: ([\w-]+) -->\n?/g, (_, name) => (FILES[name] ? `<!--@file ${FILES[name]}-->` : ""))
    .replace(/<!-- file: (\S+) -->\n?/g, (_, path) => `<!--@file ${path}-->`)
    .replace(/<!--(?!@)[\s\S]*?-->\n?/g, "")
    .replace(/<h([1-4]) id="([^"]*)"/g, (_, level, id) => (level === "1" ? "<h1" : `<h${level} id="${slug}--${id}"`))
    .replace(/<table>/g, '<div class="wide"><table>').replace(/<\/table>/g, "</table></div>")
    .replace(/(?:<!--@look ([\s\S]+?)-->\s*)?(?:<!--@file (\S+?)-->\s*)?<pre><code(?: class="language-(\w+)")?>([\s\S]*?)<\/code><\/pre>/g, (_, look, path, language = "", body) => codeBlock(file, plain(body).trimEnd(), { look, path, language }))
    // What to do and where to read on stand apart from the lesson.
    .replace(/(<h2 id="[^"]*">(Try it|Read more)<\/h2>)([\s\S]*?)(?=<h2|$)/g, (_, head, name, inside) => `<section class="${name === "Try it" ? "try" : "more"}">${head}${inside}</section>`)
    .replace(/(<h1[^>]*>[\s\S]*?<\/h1>\s*)<p>(?:<strong>You will learn:<\/strong> (\w))?/, (_, head, first) => `${head}<p class="lead">${first ? `You'll learn ${first}` : ""}`)
    .replace(/href="([^"]+)"/g, (_, to) => {
      if (/^https?:/.test(to)) return `href="${to}" target="_blank" rel="noreferrer"`;
      const [path, place] = to.split("#");
      if (files.includes(path)) return `href="#${slugOf(path)}${place ? `--${place}` : ""}"`;
      // A website shows pages, not folders and code: those open on GitHub.
      if (path.startsWith("../")) return path.endsWith(".html") ? `href="${path.slice(3)}"` : `href="${REPO}/${path.endsWith("/") ? "tree" : "blob"}/main/${path.slice(3)}" target="_blank" rel="noreferrer"`;
      throw new Error(`${file} links to ${to}, which is not there`);
    })
    .replace(/<!--@(\d+)-->/g, (_, at) => pictures[at]);
  const asked = text.match(/<!-- look:/g)?.length ?? 0, made = html.match(/class="notes"/g)?.length ?? 0;
  if (asked !== made) throw new Error(`${file}: ${asked} pieces of code have notes, and ${made} of them reached the page`);
  const words = text.replace(/```[\s\S]*?```/g, "").split(/\s+/).length;
  chapters.push({ slug, minutes: Math.max(2, Math.round(words / 180)), title: /^# (.+)$/m.exec(text)[1], html, parts: [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)] });
}
const unused = pictureNames.filter((name) => !shown.has(name));
if (unused.length) console.warn(`In no chapter: ${unused.join(", ")}`);
const colours = (name) => {
  const look = lookOf(name);
  return Object.entries({ ...look.ink, back: look.back, orange: look.orange, band: look.band ?? look.ink.line }).map(([key, value]) => `--${key}:${value}`).join(";");
};
const face = (name) => frame(76, 50, bot(lookOf(name), 5, 8, "watch", { shape: "prompt", isStill: true }));
const partOf = (slug) => PARTS.find(([, , , all]) => Object.keys(all)[0] === slug)?.[0];
const menu = chapters.map(({ slug, title, parts }, k) => `<li${partOf(slug) ? ` data-part="${partOf(slug)}"` : ""}><a href="#${slug}"><span>${k + 1}</span>${esc(title)}</a><ul>${parts.map(([, id, said]) => `<li><a href="#${id}">${said}</a></li>`).join("")}</ul></li>`).join("");
const body = chapters.map(({ slug, html, minutes }, k) => {
  const [before, after] = [chapters[k - 1], chapters[k + 1]];
  const turn = (one, word) => (one ? `<a href="#${one.slug}"><small>${word}</small>${esc(one.title)}</a>` : "<span></span>");
  return `<article id="${slug}"><p class="at">Chapter ${k + 1} of ${chapters.length} · ${minutes} min read</p>${html}<nav class="turn" aria-label="Chapters">${turn(before, "Before")}${turn(after, "Next")}</nav></article>`;
}).join("\n");
const parts = { DARK: colours("classic"), LIGHT: colours("paper"), FACES: `<span class="dark">${face("classic")}</span><span class="light">${face("paper")}</span>`, MENU: menu, BODY: body };
await Bun.write(at("../learn.html"), (await Bun.file(at("learn.html")).text()).replace(/\{\{(\w+)\}\}/g, (_, name) => parts[name]));

const built = await Bun.build({ entrypoints: [at("preview.ts")], target: "browser", format: "iife", minify: true, tsconfig: at("tsconfig.json"), define: { SAMPLES: JSON.stringify(samples), CHAPTERS: JSON.stringify(chapters.map(({ slug, title }) => [slug, title])) } });
if (!built.success) throw new AggregateError(built.logs, "The preview did not build");
const code = (await built.outputs[0].text()).replaceAll("</script", "<\\/script");
const page = await Bun.file(at("template.html")).text();
await Bun.write(at("../index.html"), page.replace("/*CODE*/", () => code));
console.log("Built index.html, learn.html and the code in learn");
