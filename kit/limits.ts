// What VS Code allows a pane. Read from the Claude Code extension 2.1.357; VSCODE.md says what each means for a design.
export const LIMITS = {
  elements: 10_000, // in one pane; past it the drawing is cut, with a note
  characters: 262_144, // of all texts and props together, and a drawing's source is one of them
  pictures: 250, // Svg elements in one tree
  depth: 32, // Boxes in Boxes
  source: 131_072, // characters of one drawing
  side: 4096, // pixels of a drawing's width or height
  redraws: 10, // a second: motion belongs in a drawing's own CSS, never in state
  inlineRows: 12, // lines above the message box before it scrolls
} as const;

type Node = { type?: unknown; props?: Record<string, unknown>; children?: unknown };
export type Weight = { elements: number; characters: number; pictures: number; depth: number };

// Weighs a tree as VS Code does, so that a test can hold a pane to its budget.
export function weigh(tree: unknown): Weight {
  const all: Weight = { elements: 0, characters: 0, pictures: 0, depth: 0 };
  const texts = (value: unknown): number =>
    typeof value === "string" ? value.length : typeof value === "object" && value !== null ? Object.values(value).reduce((sum: number, one) => sum + texts(one), 0) : 0;
  const walk = (node: unknown, depth: number): void => {
    if (Array.isArray(node)) return node.forEach((one) => walk(one, depth));
    if (typeof node === "string") return void (all.characters += node.length);
    if (typeof node !== "object" || node === null) return;
    const { type, props = {}, children = props.children } = node as Node;
    const { children: _, ...own } = props;
    all.elements += 1;
    all.characters += texts(own);
    all.depth = Math.max(all.depth, depth);
    if (type === "Svg") all.pictures += 1;
    walk(children, depth + 1);
  };
  walk(tree, 1);
  return all;
}
// The names of the limits a tree is over, at a share of each: half leaves room for a long day.
export function overBudget(weight: Weight, share = 0.5): string[] {
  return (["elements", "characters", "pictures", "depth"] as const).filter((one) => weight[one] > LIMITS[one] * (one === "depth" ? 1 : share));
}
