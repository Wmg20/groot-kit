// The code in the guide, in the colours of the look. It is done when the page is built, so the page itself needs no library.
// A few kinds of word are enough to see the shape of a piece of code, and none is orange: that stays for "look here".
const KEYWORDS = "import|export|from|default|const|let|function|return|if|else|for|of|in|while|try|catch|finally|throw|new|await|async|typeof|as|type|interface|declare|module";
const TYPED: [kind: string, rule: string][] = [
  ["note", String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`],
  // A pattern stands where a value may begin; elsewhere a stroke divides.
  ["text", String.raw`"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|` + "`(?:\\\\.|[^`\\\\])*`" + String.raw`|(?<=[(=,:!]\s*)\/(?![\/*])(?:\\.|[^\/\\\n])+\/[a-z]*`],
  ["tag", String.raw`(?<=<\/?)[A-Z]\w*`],
  ["word", String.raw`(?<![.\w$])(?:${KEYWORDS})(?![\w$:])`],
  ["value", String.raw`(?<![\w$.])(?:\d[\d_]*(?:\.\d+)?|true|false|null|undefined)(?![\w$])`],
  ["call", String.raw`[\w$]+(?=\()`],
];
const RULES: Record<string, [kind: string, rule: string][]> = {
  ts: TYPED, tsx: TYPED, js: TYPED,
  json: [["word", String.raw`"(?:\\.|[^"\\\n])*"(?=\s*:)`], ["text", String.raw`"(?:\\.|[^"\\\n])*"`], ["value", String.raw`\b(?:\d[\d.]*|true|false|null)\b`]],
  css: [["note", String.raw`\/\*[\s\S]*?\*\/`], ["word", String.raw`@[\w-]+`], ["tag", String.raw`\.[a-z][\w-]*(?=[^;{}]*\{)`], ["call", String.raw`[\w-]+(?=\s*:)`], ["value", String.raw`\b\d[\w.%]*`]],
  sh: [["note", String.raw`(?<=^|\s)#[^\n]*`], ["call", String.raw`(?<=^)[a-z]+`], ["value", String.raw`(?<=\s)--?[\w-]+`], ["text", String.raw`"[^"\n]*"|<[^>\n]+>`]],
  md: [["word", String.raw`(?<=^)(?:#+ [^\n]*|---)`], ["call", String.raw`(?<=^)[\w-]+(?=:)`], ["text", "`[^`\\n]+`"]],
};
const esc = (said: string) => said.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Each line of the code as HTML. A text over several lines is closed and opened again at each end, so that every line stands alone.
export function linesOf(code: string, language: string): string[] {
  const rules = RULES[language];
  if (!rules) return code.split("\n").map(esc);
  const all = new RegExp(rules.map(([, rule], k) => `(?<k${k}>${rule})`).join("|"), "gm");
  const put = (kind: string, said: string) => said.split("\n").map((one) => (one ? `<i class="${kind}">${esc(one)}</i>` : "")).join("\n");
  let html = "", at = 0;
  for (const found of code.matchAll(all)) {
    const which = rules.findIndex((_, k) => found.groups![`k${k}`] !== undefined);
    html += esc(code.slice(at, found.index)) + put(rules[which]![0], found[0]);
    at = found.index + found[0].length;
  }
  return (html + esc(code.slice(at))).split("\n");
}
