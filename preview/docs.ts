// "Documentation": the way into ../learn.html, by what one wants to do, and the other papers of this folder. build.mjs puts in the chapters.
import { PARTS } from "./parts";

declare const CHAPTERS: [slug: string, title: string][];

const PAPERS: [file: string, title: string, about: string][] = [
  ["https://github.com/Wmg20/groot-kit/blob/main/KIT.md", "The kit in short", "How to start with it, its files, and all its rules."],
  ["https://github.com/Wmg20/groot-kit/blob/main/VSCODE.md", "What VS Code allows", "Every limit of a pane, and what each element ignores."],
  ["https://github.com/Wmg20/groot-kit/blob/main/WRITING.md", "How Groot words things", "The bot's voice, and how to say that something failed."],
  ["https://github.com/Wmg20/groot-kit/blob/main/REFERENCES.md", "Where the ideas came from", "What we read on motion, sound and design."],
];

const missing = CHAPTERS.filter(([slug]) => !PARTS.some(([, , , all]) => slug in all)).map(([slug]) => slug);
if (missing.length) throw new Error(`In no part of the documentation: ${missing}`);

const row = (to: string, sign: string, title: string, about: string) => `<li><a href="${to}"><span class="sign">${sign}</span><b>${title}</b><span>${about}</span></a></li>`;
const chapter = ([slug, about]: [string, string]) => {
  const k = CHAPTERS.findIndex(([one]) => one === slug);
  if (k < 0) throw new Error(`The guide has no chapter "${slug}"`);
  return row(`learn.html#${slug}`, String(k + 1), CHAPTERS[k]![1], about);
};
const block = (name: string, id: string, about: string, rows: string) => `<div id="${id}" class="block"><h3>${name}</h3><p>${about}</p><ul class="docs">${rows}</ul></div>`;

export const DOCS: [string, string][] = [...PARTS.map(([name, id]) => [name, id] as [string, string]), ["Other papers", "d-papers"]];
export const docsHtml = () =>
  `<header><h2>Documentation</h2><p>A guide in ${CHAPTERS.length} chapters, from your first plugin to how Groot works inside. You need not have built one before.</p><p class="whole"><a class="do" data-icon="play" href="learn.html">Start at chapter 1</a></p></header><div>` +
  PARTS.map(([name, id, about, all]) => block(name, id, about, Object.entries(all).map(chapter).join(""))).join("") +
  block("Other papers", "d-papers", "Text files beside the guide.", PAPERS.map(([file, title, about]) => row(file, "", title, `${about} <code>${file.split("/").pop()}</code>`)).join("")) + "</div>";
