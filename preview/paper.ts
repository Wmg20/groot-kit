// VS Code's elements once more, as text: for the pictures in the guide, which are made when it is built and where there is no browser.
// What they look like follows elements.ts.
const COLUMN = 8.1875;
const ROW = 18.1875;
type Props = Record<string, any>;
export class Drawn { constructor(readonly html: string) {} }

const esc = (said: unknown) => String(said).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
export const drawn = (kids: any): string => [kids].flat(Infinity).filter((one) => one !== null && one !== undefined && typeof one !== "boolean").map((one) => (one instanceof Drawn ? one.html : esc(one))).join("");
export const h = (tag: (props: Props) => Drawn, props: Props | null, ...children: unknown[]) => tag({ ...props, children });
export const Fragment = ({ children }: Props) => new Drawn(drawn(children));

const styled = (css: Record<string, string | number | undefined>) => Object.entries(css).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}:${value}`).join(";");
const node = (name: string, css: Record<string, string | number | undefined>, inside: string, more = "") => new Drawn(`<${name} style="${esc(styled(css))}"${more}>${inside}</${name}>`);
const px = (cells: number | string | undefined, unit: number) => (typeof cells === "number" ? `${cells * unit}px` : cells);

export const Box = (p: Props) => node("div", {
  display: "flex", "box-sizing": "border-box", "min-width": 0,
  "flex-direction": p.flexDirection ?? "row", "flex-wrap": p.flexWrap ?? ((p.flexDirection ?? "row") === "row" ? "wrap" : "nowrap"), "flex-shrink": p.flexShrink, "flex-grow": p.flexGrow,
  "align-items": p.alignItems, "justify-content": p.justifyContent, overflow: p.overflow,
  width: px(p.width, COLUMN), height: px(p.height, ROW), "row-gap": px(p.rowGap ?? p.gap, ROW), "column-gap": px(p.columnGap ?? p.gap, COLUMN),
  "padding-left": px(p.paddingLeft ?? p.paddingX ?? p.padding, COLUMN), "padding-right": px(p.paddingRight ?? p.paddingX ?? p.padding, COLUMN), "padding-top": px(p.paddingY ?? p.padding, ROW), "padding-bottom": px(p.paddingY ?? p.padding, ROW),
  background: p.backgroundColor, "border-radius": p.backgroundColor || p.borderStyle ? "6px" : undefined, border: p.borderStyle ? `1px solid ${p.borderColor}` : undefined,
}, drawn(p.children));
export const Text = (p: Props) => node("span", { "font-weight": p.bold ? 600 : undefined, color: p.bold ? "var(--strong)" : undefined }, drawn(p.children));
export const Button = (p: Props) => node("span", { font: "13px/1.4 system-ui", color: "var(--mute)", border: `1px solid ${p.label ? "var(--ring)" : "transparent"}`, "border-radius": "4px", padding: p.label ? "1px 8px" : "1px 4px", "white-space": "nowrap" }, p.label ? esc(p.label) : drawn(p.children));
// A picture stands still, unless its motion is what it shows.
let isMoving = false;
export const moving = <T>(draw: () => T): T => { isMoving = true; try { return draw(); } finally { isMoving = false; } };
export const Svg = (p: Props) => {
  const source = isMoving ? p.source : String(p.source).replace(/<\/svg>$/, "<style>*{animation:none!important}</style></svg>");
  return new Drawn(`<img alt="${esc(p.alt ?? "")}" style="display:block;flex-shrink:0;max-width:100%${p.width ? `;width:${p.width}px` : ""}" src="data:image/svg+xml,${encodeURIComponent(source)}">`);
};
const FIELD = { font: "13px/1.4 system-ui", color: "var(--text)", background: "var(--raised)", border: "1px solid var(--ring)", "border-radius": "4px", padding: "1px 8px", "box-sizing": "border-box" };
export const Input = (p: Props) => node("span", { display: "flex", gap: "8px", flex: "auto" },
  node("span", { ...FIELD, flex: "auto", "min-height": p.rows ? `${p.rows * 20}px` : "22px", color: p.value ? "var(--text)" : "var(--mute)" }, esc(p.value || p.placeholder || " ")).html + (p.submitLabel ? node("span", FIELD, esc(p.submitLabel)).html : ""));
export const Select = (p: Props) => node("span", FIELD, `${esc(p.options.find((one: { value: string }) => one.value === p.value)?.label ?? p.value)} &#9662;`);
export const Code = (p: Props) => node("span", { ...FIELD, display: "block", padding: "6px 10px", font: "12px/1.5 var(--mono)", "white-space": "pre-wrap", "overflow-wrap": "anywhere" },
  String(p.source).split("\n").map((line) => node("span", { display: "block", background: p.format !== "diff" ? undefined : line.startsWith("+") ? "color-mix(in srgb,var(--go) 25%,transparent)" : line.startsWith("-") ? "color-mix(in srgb,var(--bad) 25%,transparent)" : undefined }, esc(line || " ")).html).join(""));
export const Markdown = (p: Props) => {
  const [, said = ""] = /^\[([^\]]*)\]\(([^)]*)\)$/.exec(p.text) ?? [];
  return node("span", { display: "block", "white-space": "nowrap", color: "var(--id)", font: said.startsWith("`") ? "11.7px/18px var(--mono)" : "13px/18px system-ui", padding: said.startsWith("`") ? "0 4px" : undefined }, esc(said.replace(/`/g, "")));
};
