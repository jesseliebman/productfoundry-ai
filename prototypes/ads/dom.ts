type Child = Node | string | null | undefined | false;
type Props = Record<string, string | boolean | number | ((e: Event) => void) | undefined>;

/** Builds DOM nodes. Text is always attached as text nodes (never parsed as HTML). */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (typeof v === "function") node.addEventListener(k.replace(/^on/, ""), v);
    else if (k === "value" || k === "checked" || k === "disabled" || k === "open") (node as unknown as Record<string, unknown>)[k] = v;
    else node.setAttribute(k, String(v));
  }
  for (const kid of kids) if (kid !== null && kid !== undefined && kid !== false) node.append(kid);
  return node;
}


const SVG = "http://www.w3.org/2000/svg";
/** A small picture beside a name, on a phone only. Each is a few strokes in a 32 by 32 box. It repeats the words next to it, so screen readers skip it. */
export function mini(strokes: string, dots: readonly (readonly [number, number])[] = []): SVGSVGElement {
  const make = <K extends keyof SVGElementTagNameMap>(tag: K, props: Record<string, string>) => { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(props)) n.setAttribute(k, v); return n; };
  const svg = make("svg", { class: "mini", viewBox: "0 0 32 32", "aria-hidden": "true" });
  svg.append(make("path", { d: strokes }), ...dots.map(([x, y]) => make("circle", { class: "dot", cx: String(x), cy: String(y), r: "4.5" })));
  return svg;
}
