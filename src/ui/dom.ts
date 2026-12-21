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

export const ul = (items: Child[], cls = "") => el("ul", cls ? { class: cls } : {}, ...items.map((i) => el("li", {}, i)));
