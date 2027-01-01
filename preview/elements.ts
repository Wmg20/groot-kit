// The browser's stand-in for VS Code's elements, close enough to judge a design by: a Box's cells, a row that wraps unless told not to, its
// rounded colour, a Button of VS Code's own size, a link written as code, and a drawing shown as an image that never grows past its room. The pane itself has the last word: /groot-kit.
const COLUMN = 8.1875;
const ROW = 18.1875;
type Props = Record<string, any>;

const flat = (kids: any): Node[] =>
  [kids].flat(Infinity).filter((one) => one !== null && one !== undefined && typeof one !== "boolean").map((one) => (one instanceof Node ? one : document.createTextNode(String(one))));

export function h(tag: (props: Props) => Node, props: Props | null, ...children: unknown[]): Node {
  return tag({ ...props, children });
}
export function Fragment({ children }: Props): Node {
  const all = document.createDocumentFragment();
  all.append(...flat(children));
  return all;
}

function make(name: string, props: Props, css: Record<string, string | number | undefined>): HTMLElement {
  const node = document.createElement(name);
  if (props.key) node.dataset.key = props.key;
  for (const [key, value] of Object.entries(css)) if (value !== undefined) (node.style as any)[key] = String(value);
  return node;
}
const px = (cells: number | string | undefined, unit: number) => (typeof cells === "number" ? `${cells * unit}px` : cells);

export function Box(p: Props): Node {
  const node = make("div", p, {
    display: "flex", boxSizing: "border-box", minWidth: "0",
    flexDirection: p.flexDirection ?? "row", flexWrap: p.flexWrap ?? ((p.flexDirection ?? "row") === "row" ? "wrap" : "nowrap"), flexShrink: p.flexShrink, flexGrow: p.flexGrow,
    alignItems: p.alignItems, justifyContent: p.justifyContent, overflow: p.overflow,
    width: px(p.width, COLUMN), height: px(p.height, ROW), rowGap: px(p.rowGap ?? p.gap, ROW), columnGap: px(p.columnGap ?? p.gap, COLUMN),
    paddingLeft: px(p.paddingLeft ?? p.paddingX, COLUMN), paddingRight: px(p.paddingRight ?? p.paddingX, COLUMN), paddingTop: px(p.paddingY, ROW), paddingBottom: px(p.paddingY, ROW),
    background: p.backgroundColor, borderRadius: p.backgroundColor || p.borderStyle ? "6px" : undefined, border: p.borderStyle ? `1px solid ${p.borderColor}` : undefined,
  });
  node.append(...flat(p.children));
  return node;
}

// A drawing without its motion, as for who asks for less: each reads without it. `play` starts and stops all in one place.
export const still = (source: string) => source.replace(/<\/svg>$/, "<style>*{animation:none!important}</style></svg>");
// Whether new drawings move, and one drawing made to: it is ready before it is shown, so that nothing blinks.
let isMoving = false;
export const setMoving = (is: boolean) => void (isMoving = is);
export const drawnAs = (source: string) => `data:image/svg+xml,${encodeURIComponent(isMoving ? source : still(source))}`;
export async function play(place: Element): Promise<void> {
  await Promise.all([...place.querySelectorAll<HTMLImageElement>("img[data-source]")].map(async (one) => {
    const next = new Image();
    // A name of its own, or the browser goes on with the one that has already played.
    next.src = `data:image/svg+xml,${one.dataset.source}${encodeURIComponent(`<!--${Date.now()}-->`)}`;
    await next.decode().catch(() => undefined);
    one.src = next.src;
  }));
}
// Puts new nodes in place of the old ones once their drawings are ready. The last to ask wins.
const turns = new WeakMap<Element, number>();
export async function swap(place: Element, ...nodes: Node[]): Promise<void> {
  const turn = (turns.get(place) ?? 0) + 1;
  turns.set(place, turn);
  const holder = document.createElement("div");
  holder.append(...nodes);
  if (place.childNodes.length > 0) await Promise.all([...holder.querySelectorAll("img")].map((one) => one.decode().catch(() => undefined)));
  if (turns.get(place) !== turn) return;
  // Who types goes on typing: the new field takes over the words, the place in them and the keys.
  const typed = document.activeElement as HTMLInputElement | null;
  const key = typed && place.contains(typed) && /^(INPUT|TEXTAREA)$/.test(typed.tagName) ? typed.dataset.key : undefined;
  const at = key ? typed!.selectionStart : null;
  const words = typed?.value;
  place.replaceChildren(...holder.childNodes);
  const next = key ? [...place.querySelectorAll<HTMLInputElement>("input,textarea")].find((one) => one.dataset.key === key) : undefined;
  if (next) { next.value = words ?? ""; next.focus({ preventScroll: true }); next.setSelectionRange(at, at); }
}

export function Svg(p: Props): Node {
  const node = make("img", p, { display: "block", flexShrink: 0, width: p.width ? `${p.width}px` : undefined, maxWidth: "100%" }) as HTMLImageElement;
  node.alt = p.alt;
  node.dataset.source = encodeURIComponent(p.source);
  node.src = drawnAs(p.source);
  return node;
}

export function Button(p: Props): Node {
  const node = make("button", p, { font: "13px system-ui", color: "var(--mute)", background: "none", border: "1px solid transparent", borderRadius: "4px", padding: "1px 4px", whiteSpace: "nowrap", cursor: "pointer" });
  node.append(...flat(p.children));
  node.onclick = () => p.onPress?.({ surface: "vscode" });
  return node;
}

// VS Code's own fields and code have the colours of its theme, never those of a look: here its dark theme, or its light one on a light look.
const own = (name: string) => `var(--vs-${name})`;
const FIELD = { font: "13px/1.4 system-ui", color: own("text"), background: own("field"), border: `1px solid ${own("edge")}`, borderRadius: "4px", padding: "0 8px", flex: "16ch", minWidth: "8ch", maxWidth: "100%", minHeight: "22px", boxSizing: "border-box" };
export function Input(p: Props): Node {
  const form = make("form", {}, { display: "flex", gap: "8px", flex: "auto", minWidth: "0", margin: "0", alignItems: p.rows ? "flex-start" : "center" });
  const field = make(p.rows ? "textarea" : "input", p, { ...FIELD, resize: "none" }) as HTMLInputElement;
  field.placeholder = p.placeholder ?? "";
  field.setAttribute("aria-label", p.label ?? p.placeholder ?? "Plugin field");
  if (p.rows) field.setAttribute("rows", String(p.rows));
  field.value = p.value ?? "";
  field.oninput = () => p.onInput?.(field.value);
  field.onkeydown = (event) => { if (p.rows && event.key === "Enter" && !(event.shiftKey && p.rows > 1)) { event.preventDefault(); p.onSubmit?.(field.value); } };
  form.onsubmit = (event) => { event.preventDefault(); p.onSubmit?.(field.value); };
  form.append(field);
  if (p.submitLabel) {
    const send = make("button", {}, { font: "13px/1.4 system-ui", color: own("text"), background: own("field"), border: `1px solid ${own("edge")}`, borderRadius: "4px", minHeight: "22px", padding: "0 8px" });
    send.textContent = p.submitLabel;
    form.append(send);
  }
  return form;
}
export function Select(p: Props): Node {
  const { background: _, ...rest } = FIELD;
  const node = make("select", p, { ...rest, backgroundColor: own("field"), padding: "0 26px 0 8px", height: "22px" }) as HTMLSelectElement;
  node.setAttribute("aria-label", p.label ?? "Plugin choice");
  node.append(...p.options.map((one: { value: string; label?: string }) => new Option(one.label ?? one.value, one.value)));
  node.value = p.value ?? p.options[0]?.value;
  node.onchange = () => p.onSelect?.(node.value);
  return node;
}
export function Code(p: Props): Node {
  const node = make("pre", p, { margin: "2px 0", padding: "6px 10px", font: "12px/1.5 'JetBrains Mono',Menlo,Monaco,monospace", color: own("text"), background: own("field"), border: `1px solid ${own("edge")}`, borderRadius: "6px", whiteSpace: "pre-wrap", overflowWrap: "anywhere" });
  // The page colours a diff alone; VS Code colours the other languages too.
  for (const line of String(p.source).split("\n")) {
    const row = make("div", {}, p.format === "diff" ? { background: line.startsWith("+") ? "color-mix(in srgb,var(--go) 25%,transparent)" : line.startsWith("-") ? "color-mix(in srgb,var(--bad) 25%,transparent)" : undefined } : {});
    row.textContent = line || " ";
    node.append(row);
  }
  return node;
}
export function Markdown(p: Props): Node {
  const [, said = "", href = ""] = /^\[([^\]]*)\]\(([^)]*)\)$/.exec(p.text) ?? [];
  const isCode = said.startsWith("`");
  const node = make("a", p, {
    display: "block", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", color: "var(--id)", lineHeight: "18px",
    font: isCode ? "11.7px/18px 'JetBrains Mono',Menlo,Monaco,monospace" : "13px/18px system-ui", padding: isCode ? "0 4px" : undefined,
  }) as HTMLAnchorElement;
  node.textContent = said.replace(/`/g, "");
  if (!said.trim()) node.setAttribute("aria-label", String(p.key ?? "press"));
  node.href = href;
  node.onclick = (event) => {
    event.preventDefault();
    p.onLinkPress?.({ href });
  };
  return node;
}
