import { el } from "../../src/ui/dom";

/** The twelve things the prototype phone can do, one per requirement. All of it is simulated and stays on the page. */
type Used = () => void;
const section = (title: string, ...kids: (Node | string)[]) => el("section", { class: "px-sec", tabindex: "-1" }, el("h4", {}, title), ...kids);
const status = (t = "") => el("p", { class: "px-status", role: "status" }, t);
/** Some presses replace the button that was pressed. Focus then goes to the next thing in the same part of the phone. */
function btn(label: string, press: () => void, extra: Record<string, string | boolean> = {}): HTMLButtonElement {
  const b: HTMLButtonElement = el("button", { type: "button", class: "px-btn", ...extra, onclick: () => {
    const part = b.closest<HTMLElement>(".px-sec");
    press();
    if (!b.isConnected) (part?.querySelector<HTMLElement>("button") ?? part)?.focus({ preventScroll: true });
  } }, label);
  return b;
}

/** What has to be pressed before anybody can say a part works. */
export const HOW_TO_TRY: Record<string, string> = {
  map: "mark a step done", handoff: "send the step to somebody", resume: "stop for today",
  load: "load the list", explain: "ask what's wrong with row 47", fix: "type a price and save it",
  one: "put a product up", shopper: "see it as a shopper", down: "take it down",
  together: "book a time", stopped: "pick what stopped somebody", tally: "count somebody who finished",
};

const features: Record<string, (used: Used) => HTMLElement> = {
  map: (used) => {
    const steps = [{ t: "Add your logo", m: 2, done: true }, { t: "Load your products", m: 15, done: false }, { t: "Connect your bank", m: 5, done: false }, { t: "Set your shipping", m: 10, done: false }];
    const left = el("p", { class: "px-card", role: "status" }), list = el("ul", { class: "px-list" });
    const draw = () => {
      const open = steps.filter((x) => !x.done);
      left.textContent = open.length ? `About ${open.reduce((a, x) => a + x.m, 0)} minutes left` : "All done. Open for business.";
      list.replaceChildren(...steps.map((x) => el("li", {}, x.done ? `✓ ${x.t}` : `${x.t}, ${x.m} min `, x.done ? null : btn("Done", () => { x.done = true; draw(); used(); }, { "aria-label": `Mark done: ${x.t}` }))));
    };
    draw();
    return section("Your setup", left, list);
  },
  handoff: (used) => {
    const who = el("select", { "aria-label": "Send this step to" }, ...["Dana, the bookkeeper", "Lee, the web person"].map((x) => el("option", { value: x }, x)));
    const msg = status(), row = el("div", {});
    const ask = () => row.replaceChildren(who, btn("Send", () => { const to = (who as HTMLSelectElement).value.split(",")[0]!; row.replaceChildren(el("p", {}, `Waiting on ${to} `), btn("Remind", () => (msg.textContent = `Reminder sent to ${to} (simulated)`)), btn("Take it back", () => { msg.textContent = ""; ask(); })); msg.textContent = "Sent (simulated). Keep going with the rest."; used(); }));
    ask();
    return section("Don't have the bank password?", row, msg);
  },
  resume: (used) => {
    const place = el("div", {});
    let note = "Ships from Ohio";
    const inside = () => { const box = el("input", { type: "text", value: note, "aria-label": "Shipping note" }); place.replaceChildren(box, " ", btn("Stop for today", () => { note = box.value; place.replaceChildren(el("p", {}, "See you later. Your place is saved. "), btn("Come back", inside)); used(); })); };
    inside();
    return section("Shipping", place);
  },
  load: (used) => {
    const msg = status();
    return section("Load your products", btn("Load my-products.xls", () => { msg.textContent = "112 products loaded. 3 need a fix."; used(); }), msg);
  },
  explain: (used) => {
    const why = el("p", { class: "px-card", hidden: true }, "Row 47, Blue Mug. The price says \"ask Tom\". It has to be a number.");
    return section("3 need a fix", btn("What's wrong with row 47?", () => { why.hidden = !why.hidden; used(); }), why);
  },
  fix: (used) => {
    const msg = status(), price = el("input", { type: "text", inputmode: "decimal", "aria-label": "Price for Blue Mug" });
    return section("Blue Mug", price, " ", btn("Save", () => {
      const ok = /^\$?\d+(\.\d\d)?$/.test(price.value.trim());
      msg.textContent = ok ? "Row 47 loaded. The other 114 rows were left alone." : "A price is a number, like 12.50.";
      if (ok) used();
    }), msg);
  },
  one: (used) => {
    const msg = status(), pick = el("select", { "aria-label": "Your first product" }, ...["Blue Mug", "Red Mug"].map((x) => el("option", { value: x }, x)));
    return section("Start with one", pick, btn("Put it up", () => { msg.textContent = `${(pick as HTMLSelectElement).value} is for sale (simulated)`; used(); }), msg);
  },
  shopper: (used) => {
    const card = el("div", { class: "px-card", hidden: true }, el("strong", {}, "Blue Mug"), el("p", {}, "$12.50, plus $4 shipping"), el("p", {}, "Arrives in 3 to 5 days"));
    return section("Before it goes up", btn("See it as a shopper", () => { card.hidden = !card.hidden; used(); }), card);
  },
  down: (used) => {
    const msg = status("Blue Mug is for sale");
    const b = btn("Take it down", () => { const up = b.textContent === "Take it down"; msg.textContent = up ? "Blue Mug is not for sale" : "Blue Mug is for sale"; b.textContent = up ? "Put it back up" : "Take it down"; used(); });
    return section("Changed your mind?", b, msg);
  },
  together: (used) => {
    const msg = status(), when = el("select", { "aria-label": "Time to do setup together" }, ...["Tuesday at 10", "Thursday at 2"].map((x) => el("option", { value: x }, x)));
    return section("Do setup with us", when, btn("Book it", () => { msg.textContent = `Booked for ${(when as HTMLSelectElement).value} (simulated). Setup can wait until then.`; used(); }), msg);
  },
  stopped: (used) => {
    const msg = status(), count: Record<string, number> = {};
    return section("What stopped them?", ...["Couldn't see what was left", "The list wouldn't load", "Never saw it work"].map((x) => btn(x, () => { count[x] = (count[x] ?? 0) + 1; msg.textContent = `${x}: ${count[x]} so far (simulated)`; used(); })), msg);
  },
  tally: (used) => {
    let done = 0;
    const msg = status("0 of 20 finished");
    return section("Who finished?", btn("Count one more", () => { done = Math.min(20, done + 1); msg.textContent = `${done} of 20 finished (simulated)`; used(); }), msg);
  },
};

export const PHONE_FEATURES = Object.keys(features);
/** Builds the phone with exactly the features whose requirements were kept, and says when each one is used. */
export function buildPhone(keys: string[], used: (feature: string, said: string) => void): HTMLElement {
  return el("div", { class: "phone", role: "group", "aria-label": "Interactive prototype" }, el("div", { class: "phone-top" }, "Shelfmate (prototype)"), el("div", { class: "px-body" }, ...keys.map((k) => {
    const part: HTMLElement = features[k]!(() => used(k, part.querySelector(".px-status")?.textContent ?? ""));
    return part;
  })));
}
