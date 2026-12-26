import { el } from "../../src/ui/dom";

/**
 * One screen at a time. The button that moves you on is always in the same corner, and there is only ever one.
 * The address changes with each step, so the browser's own Back button works. It also holds what was picked, so a
 * reload comes back to the same place. Nothing is stored anywhere else.
 */
export const PORTFOLIO = "https://jesseliebman.github.io/jesse-liebman-portfolio/";
export type Kid = Node | string | null | undefined | false;
export interface Next { label: string }
export interface Step {
  id: string;
  label: string;
  draw: () => Kid[];
  /** The one button. A string instead means there is something to do first, and says what. */
  next: () => Next | string;
  /** On the last step: true once there is nothing left to do here, and the case study becomes the one button. */
  done?: () => boolean;
  /** Return true to handle Back inside the step. */
  back?: () => boolean;
  /** True while Back has somewhere to go inside the first step. */
  canBack?: () => boolean;
}
export interface FlowOptions {
  product: string;
  /** What it does, in a few plain words, beside the name and in the page title. */
  plain?: string;
  note: string;
  /** What the demo shows, in one sentence. */
  shows: string;
  /** The case study, offered on the last step. */
  built: string;
  /** Few enough steps to show every name on a phone. Otherwise a phone shows numbers, and the name of the one you're on. Whose demo it is then goes under the first screen, not above it. */
  names?: boolean;
  steps: Step[];
  allowed: () => number;
  /** What was picked, for the address. */
  choices: () => Record<string, string>;
  /** Puts back what an address holds. `own` is false when it came from somewhere else, such as a link. */
  load: (choices: URLSearchParams, own: boolean) => void;
  /** False while choices that came with a link are still waiting for the visitor to say they're theirs. */
  own: () => boolean;
}

export function createFlow(root: HTMLElement, o: FlowOptions) {
  let at = 0, seen = 0;
  const made = "How I made it";
  const live = el("p", { class: "sr", role: "status" });
  const screen = el("main", { id: "main", tabindex: "-1" });
  const progress = el("ol", { class: "progress" });
  /** On a phone the count and the step's name are here, beside the numbers. On a wide screen the name is on the step itself, and the count is in the bar. */
  const now = el("p", { class: "now" }), count = el("p", { class: "count" });
  const hint = el("p", { class: "hint", id: "hint" });
  const back = el("button", { type: "button", id: "back", class: "back", onclick: () => { if (o.steps[at]!.back?.()) return redraw(); go(at - 1); } }, "Back");
  const next = el("button", { type: "button", id: "next", class: "next", onclick: () => { if (typeof o.steps[at]!.next() !== "string") go(at + 1); } });
  const built = el("a", { id: "built", class: "back", href: o.built }, made);
  const bar = el("nav", { class: "bar", "aria-label": "Back and next" }, back, el("div", { class: "where" }, count, hint), built, next);

  /** Whose demo this is, for somebody who came straight here. Only on the first screen, so it's read once. */
  const by = el("p", { class: "by" }, `A demo by Jesse Liebman. ${o.shows} `, el("a", { id: "how", href: o.built }, made));

  /** The address for a step, with what was picked. Empty until there's something to say. */
  function address(i: number) {
    const picks = new URLSearchParams(o.choices()).toString();
    return i === 0 && !picks && !location.hash ? "" : `#${o.steps[i]!.id}${picks ? `?${picks}` : ""}`;
  }
  /** Some preview frames refuse address changes. The steps still have to work there. */
  function write(how: "pushState" | "replaceState") {
    const to = address(at), state = { own: o.own() };
    if (how === "replaceState" && location.hash === to && (history.state as { own?: boolean } | null)?.own === state.own) return;
    try { history[how](state, "", to || undefined); } catch { /* only reload and the browser's own Back are lost */ }
  }

  function redraw() {
    const step = o.steps[at]!, had = document.activeElement as HTMLElement | null, focus = had?.id;
    screen.replaceChildren(el("section", { class: `screen s-${step.id}` }, el("div", { class: "in" }, ...step.draw())));
    refresh();
    if (document.activeElement === had) return;
    // The same control if it was kept, or the new one with the same name.
    if (had?.isConnected) had.focus({ preventScroll: true });
    else if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  }
  /** Only the step names, the button and the address, so typing in a box never redraws the box. */
  function refresh() {
    const reach = o.allowed(), n = o.steps[at]!.next(), focused = document.activeElement?.closest("li")?.dataset.step;
    progress.replaceChildren(...o.steps.map((x, i) => el("li", { "data-step": i }, el("button", { type: "button", "aria-current": i === at ? "step" : undefined, disabled: i > Math.min(seen, reach), onclick: () => go(i) }, el("span", { class: "n", "aria-hidden": "true" }, String(i + 1)), el("span", { class: "sr" }, `Step ${i + 1}: `), el("span", { class: "name" }, x.label)))));
    if (focused) progress.querySelector<HTMLElement>(`[data-step="${focused}"] button`)?.focus({ preventScroll: true });
    const place = `Step ${at + 1} of ${o.steps.length}`, name = o.steps[at]!.label;
    now.replaceChildren(el("span", { class: "nth" }, place), " ", el("span", {}, name));
    count.textContent = `${place}: ${name}`;
    by.hidden = at > 0 || !!o.steps[0]!.canBack?.();
    back.hidden = at === 0 && !o.steps[0]!.canBack?.();
    const last = at === o.steps.length - 1;
    bar.classList.toggle("end", last);
    built.hidden = !last;
    built.className = o.steps[at]!.done?.() ? "next" : "back";
    next.hidden = typeof n === "string";
    hint.textContent = typeof n === "string" ? n : "";
    if (typeof n !== "string") next.textContent = n.label;
    write("replaceState");
  }
  const clamp = (i: number) => Math.max(0, Math.min(i, o.steps.length - 1, o.allowed()));
  function show(i: number, focus = true) {
    at = clamp(i);
    seen = Math.max(seen, at);
    redraw();
    window.scrollTo({ top: 0, behavior: "instant" });
    if (focus) screen.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    document.title = `${o.steps[at]!.label} · ${o.product}${o.plain ? `: ${o.plain}` : ""}`;
  }
  function go(i: number) {
    const to = clamp(i);
    if (to !== at) { at = to; write("pushState"); }
    show(to);
  }
  /** Reads the address. Anything it can't make sense of is left out, and the address is put right afterwards. */
  function read(own: boolean): number {
    const [id, picks] = location.hash.slice(1).split("?");
    if (picks) o.load(new URLSearchParams(picks), own);
    return Math.max(0, o.steps.findIndex((x) => x.id === id));
  }
  // An entry this page wrote only says which step. Anything else is an address somebody typed or pasted.
  window.addEventListener("popstate", () => show(history.state ? Math.max(0, o.steps.findIndex((x) => x.id === location.hash.slice(1).split("?")[0])) : read(false)));

  root.append(
    el("header", { class: "top" }, el("p", { class: "brand" }, o.product), o.plain && el("p", { class: "plain-line" }, o.plain), el("a", { href: PORTFOLIO }, "← Jesse's site"), el("p", { class: "made-up" }, o.note), !o.names && by),
    el("nav", { class: `path${o.names ? " names" : ""}`, "aria-label": "Steps" }, now, progress),
    screen,
    ...(o.names ? [el("footer", { class: "about" }, by)] : []),
    bar,
    live);
  document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); screen.focus(); });
  return {
    go, redraw, refresh,
    start: () => show(read((history.state as { own?: boolean } | null)?.own === true), false),
    say: (t: string) => { live.textContent = t; },
  };
}

/** Every screen has one headline, and it takes focus when the screen changes. */
export const title = (text: string, sub?: string): Kid[] => [el("h1", { tabindex: "-1" }, text), sub ? el("p", { class: "sub" }, sub) : null];

/** The end of the demo is never a dead end: the other two apps by the question each answers, then the way home. */
const OTHERS = [
  ["ca", "What does your team do?", "Capability Atlas", "https://jesseliebman.github.io/capability-atlas/"],
  ["qf", "Which stores are people heading to?", "QueryForge", "https://jesseliebman.github.io/queryforge/"],
] as const;
export const onward = (home = true): HTMLElement => el("section", { class: "onward", "aria-labelledby": "onward-h" }, el("h2", { id: "onward-h" }, "Try another app"),
  el("ul", {}, ...OTHERS.map(([c, ask, name, href]) => el("li", {}, el("a", { class: `go ${c}`, href }, el("strong", {}, ask), el("span", {}, name))))),
  home && el("p", {}, el("a", { id: "home", href: PORTFOLIO }, "Back to Jesse's site")));
