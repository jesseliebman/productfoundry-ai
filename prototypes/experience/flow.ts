import { el } from "../../src/ui/dom";

/**
 * One screen at a time. The button that moves you on is always in the same corner, and there is only ever one.
 * The address changes with each step, so the browser's own Back button works.
 */
export const PORTFOLIO = "https://jesseliebman.github.io/jesse-liebman-portfolio/";
export type Kid = Node | string | null | undefined | false;
export interface Next { label: string; go?: () => void }
export interface Step {
  id: string;
  label: string;
  /** One line on why this step matters, above the headline. */
  why: string;
  draw: () => Kid[];
  /** The one button. A string instead means there is something to do first, and says what. */
  next: () => Next | string;
  /** Return true to handle Back inside the step. */
  back?: () => boolean;
}
export interface FlowOptions { product: string; note: string; steps: Step[]; allowed: () => number; /** Sits in the header, for the tour. */ extra?: Node }

export function createFlow(root: HTMLElement, o: FlowOptions) {
  let at = 0, seen = 0;
  const live = el("p", { class: "sr", role: "status" });
  const screen = el("main", { id: "main", tabindex: "-1" });
  const progress = el("ol", { class: "progress" });
  const count = el("p", { class: "count" });
  const hint = el("p", { class: "hint", id: "hint" });
  const back = el("button", { type: "button", id: "back", class: "back", onclick: () => { if (o.steps[at]!.back?.()) return redraw(); go(at - 1); } }, "Back");
  const next = el("button", { type: "button", id: "next", class: "next", onclick: () => { const n = o.steps[at]!.next(); if (typeof n === "string") return; if (n.go) n.go(); else go(at + 1); } });

  function redraw() {
    const step = o.steps[at]!, focus = document.activeElement?.id;
    screen.replaceChildren(el("section", { class: `screen s-${step.id}` }, el("div", { class: "in" }, el("p", { class: "matters" }, step.why), ...step.draw())));
    refresh();
    if (focus && document.activeElement?.id !== focus) document.getElementById(focus)?.focus({ preventScroll: true });
  }
  /** Only the step names and the button, so typing in a box never redraws the box. */
  function refresh() {
    const reach = o.allowed(), n = o.steps[at]!.next();
    progress.replaceChildren(...o.steps.map((x, i) => el("li", {}, el("button", { type: "button", "aria-current": i === at ? "step" : undefined, disabled: i > Math.min(seen, reach), onclick: () => go(i) }, el("span", { class: "sr" }, `Step ${i + 1}: `), x.label))));
    count.textContent = `Step ${at + 1} of ${o.steps.length}`;
    back.hidden = at === 0;
    next.hidden = typeof n === "string";
    hint.textContent = typeof n === "string" ? n : "";
    if (typeof n !== "string") next.textContent = n.label;
  }
  function show(i: number, focus = true) {
    at = Math.max(0, Math.min(i, o.steps.length - 1, o.allowed()));
    seen = Math.max(seen, at);
    redraw();
    window.scrollTo({ top: 0, behavior: "instant" });
    if (focus) screen.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    document.title = `${o.steps[at]!.label} · ${o.product} prototype`;
  }
  function go(i: number) {
    const to = Math.max(0, Math.min(i, o.steps.length - 1, o.allowed()));
    // Some preview frames refuse address changes. The steps still have to work there.
    if (to !== at) try { history.pushState(null, "", `#${o.steps[to]!.id}`); } catch { /* only the browser's own Back is lost */ }
    show(to);
  }
  const fromAddress = () => Math.max(0, o.steps.findIndex((x) => `#${x.id}` === location.hash));
  window.addEventListener("popstate", () => show(fromAddress()));

  root.append(
    el("header", { class: "top" }, el("p", { class: "brand" }, o.product), el("p", { class: "made-up" }, o.note), o.extra, el("a", { href: PORTFOLIO }, "Back to Jesse's portfolio")),
    el("nav", { class: "path", "aria-label": "Steps" }, progress),
    screen,
    el("div", { class: "bar", role: "group", "aria-label": "Move between steps" }, back, el("div", { class: "where" }, count, hint), next),
    live);
  document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); screen.focus(); });
  return {
    go, redraw, refresh,
    /** Shows a step for the tour without adding to the browser's history. */
    peek: (i: number) => show(i, false),
    start: () => show(fromAddress(), false),
    restart: () => { seen = 0; go(0); },
    /** Remembers the step for the tour, and returns the way back to it. */
    save: () => { const was = at, reached = seen; return () => { seen = reached; show(was, false); seen = reached; }; },
    say: (t: string) => { live.textContent = t; },
  };
}

/** Every screen has one headline, and it takes focus when the screen changes. */
export const title = (text: string, sub?: string): Kid[] => [el("h1", { tabindex: "-1" }, text), sub ? el("p", { class: "sub" }, sub) : null];
