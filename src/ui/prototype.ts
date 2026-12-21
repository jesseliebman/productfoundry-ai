import { el } from "./dom";

/** Shared, local-to-the-prototype state. Not part of the decision record. */
interface Proto {
  downloaded: boolean;
  airplane: boolean;
}

type Builder = (p: Proto, rerender: () => void) => HTMLElement;

const section = (title: string, ...kids: (Node | string)[]) => el("section", { class: "px-sec" }, el("h4", {}, title), ...kids);
const status = () => el("p", { class: "px-status", role: "status", "aria-live": "polite" });
const btn = (label: string, onclick: (e: Event) => void, extra: Record<string, string | boolean> = {}) => el("button", { type: "button", class: "px-btn", onclick, ...extra }, label);

const features: Record<string, Builder> = {
  share: () => {
    const msg = status();
    const guest = el("div", { class: "px-card", hidden: true }, el("strong", {}, "Guest view (no account)"), el("p", {}, "Cedar Ridge loop"), el("p", {}, "Meet: Trailhead lot B, Saturday 8:00"), el("p", {}, "Route: 8.2 km loop"));
    return section("Share the trip", btn("Copy share link", () => (msg.textContent = "Link copied (simulated)")), btn("Preview as guest", () => { guest.hidden = !guest.hidden; }), msg, guest);
  },
  rsvp: () => {
    const list = el("ul", { class: "px-list" });
    const state = { you: "" };
    const msg = status();
    const roleSel = el("select", { "aria-label": "Your role" }, ...["Navigator", "Driver", "Cook"].map((r) => el("option", { value: r }, r)));
    const draw = () => {
      list.replaceChildren(
        el("li", {}, "Ana (organizer): Going, Driver"),
        ...(state.you ? [el("li", {}, `You: Going, ${state.you}`)] : []),
        ...(state.you ? [] : [el("li", { class: "px-muted" }, "Unconfirmed: Ben, Chi, You "), ]),
      );
      if (!state.you) list.append(el("li", {}, btn("Remind unconfirmed", () => (msg.textContent = "Reminder sent to Ben and Chi (simulated)"))));
      else list.append(el("li", { class: "px-muted" }, "Unconfirmed: Ben, Chi"));
    };
    draw();
    return section("Who is going", roleSel, btn("I'm going", () => { state.you = (roleSel as HTMLSelectElement).value; draw(); msg.textContent = "Organizer sees your response (simulated)"; }), list, msg);
  },
  gear: () => {
    const items: { name: string; by: string }[] = [{ name: "Stove", by: "Ana" }, { name: "Water filter", by: "" }, { name: "First aid kit", by: "" }];
    const list = el("ul", { class: "px-list" });
    const draw = () =>
      list.replaceChildren(
        ...items.map((it) =>
          el("li", {}, `${it.name}: `, it.by ? el("strong", {}, `claimed by ${it.by}`) : btn("Claim", () => { it.by = "You"; draw(); }, { "aria-label": `Claim ${it.name}` })),
        ),
      );
    draw();
    return section("Shared gear", list);
  },
  download: (p, rerender) => {
    const bar = el("progress", { max: 100, value: p.downloaded ? 100 : 0, "aria-label": "Download progress" });
    const msg = status();
    const b = btn(p.downloaded ? "Downloaded" : "Download (48 MB)", () => {
      let v = 0;
      (b as HTMLButtonElement).disabled = true;
      const t = setInterval(() => {
        v += 25;
        (bar as HTMLProgressElement).value = v;
        if (v >= 100) {
          clearInterval(t);
          p.downloaded = true;
          msg.textContent = "Available offline";
          rerender();
        }
      }, 250);
    }, { disabled: p.downloaded });
    if (p.downloaded) msg.textContent = "Available offline";
    return section("Cedar Ridge loop", b, bar, msg);
  },
  offline: (p, rerender) => {
    const cb = el("input", { type: "checkbox", id: "px-air", checked: p.airplane, onchange: (e) => { p.airplane = (e.target as HTMLInputElement).checked; rerender(); } });
    const map = el("div", { class: "px-map", role: "status", "aria-live": "polite" });
    if (!p.airplane) map.textContent = "Online: map loads from the network";
    else if (p.downloaded) map.textContent = "Offline: map and your position shown from the download";
    else map.textContent = "Offline: no map stored. Download this route before the trip.";
    return section("Navigate", el("label", { for: "px-air" }, cb, " Airplane mode (no signal)"), map);
  },
  fresh: () => {
    const row = el("p", { class: "px-row" });
    const msg = status();
    const draw = (old: boolean) => {
      row.replaceChildren(`Cedar Ridge loop, downloaded ${old ? "41 days ago" : "just now"} `, el("strong", {}, old ? "Out of date" : "Up to date"), " ", ...(old ? [btn("Update", () => { draw(false); msg.textContent = "Updated (simulated)"; })] : []));
    };
    draw(true);
    return section("Downloads", row, msg);
  },
  bestday: () => {
    const data: Record<string, { day: string; why: string }> = {
      "Cedar Ridge loop": { day: "Saturday", why: "Clear morning, wind under 15 km/h, no rain before 16:00." },
      "Fern Hollow trail": { day: "Sunday", why: "Saturday has a 60% chance of rain; Sunday stays dry." },
    };
    const out = el("div", { class: "px-card", role: "status", "aria-live": "polite" });
    const sel = el("select", { "aria-label": "Route", onchange: () => draw() }, ...Object.keys(data).map((r) => el("option", { value: r }, r)));
    const draw = () => {
      const d = data[(sel as HTMLSelectElement).value]!;
      out.replaceChildren(el("strong", {}, `Best day: ${d.day}`), el("p", {}, d.why));
    };
    draw();
    return section("Planner", sel, out);
  },
  alert: () => {
    const msg = el("p", { class: "px-card", role: "status", "aria-live": "polite" }, "No alerts yet");
    const cb = el("input", { type: "checkbox", id: "px-alert", checked: true });
    return section("Alerts", el("label", { for: "px-alert" }, cb, " Alert me about severe conditions"), btn("Simulate severe forecast", () => {
      msg.textContent = (cb as HTMLInputElement).checked ? "Alert: severe wind forecast for Saturday 14:00. Consider Sunday." : "Alerts are off, so no alert was sent.";
    }), msg);
  },
  effort: () => section("Route detail", el("p", { class: "px-row" }, "Elevation gain 640 m, distance 8.2 km, estimated time 3 h 40 min"), el("p", {}, el("strong", {}, "Difficulty: Moderate"))),
};

/** Features the prototype knows how to render. */
export const FEATURE_KEYS = Object.keys(features);

/** Builds the phone-frame prototype containing exactly the given features. */
export function buildPrototype(featureKeys: string[]): HTMLElement {
  const p: Proto = { downloaded: false, airplane: false };
  const body = el("div", { class: "px-body" });
  const draw = () => {
    const active = document.activeElement?.id;
    body.replaceChildren(...featureKeys.map((k) => (features[k] as Builder)(p, draw)));
    if (active) document.getElementById(active)?.focus();
  };
  draw();
  return el("div", { class: "phone", role: "group", "aria-label": "Interactive prototype" }, el("div", { class: "phone-top" }, "Fernwood (prototype)"), body, featureKeys.length ? null : el("p", { class: "px-muted" }, "No requirements accepted, so nothing to show."));
}
