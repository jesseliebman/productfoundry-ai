import { el } from "../../src/ui/dom";

/** The nine things the prototype phone can do, one per requirement. All of it is simulated and stays on the page. */
const section = (title: string, ...kids: (Node | string)[]) => el("section", { class: "px-sec" }, el("h4", {}, title), ...kids);
const status = (t = "") => el("p", { class: "px-status", role: "status" }, t);
const btn = (label: string, onclick: () => void, extra: Record<string, string | boolean> = {}) => el("button", { type: "button", class: "px-btn", onclick, ...extra }, label);

const features: Record<string, () => HTMLElement> = {
  map: () => {
    const steps = [{ t: "Add your logo", m: 2, done: true }, { t: "Load your products", m: 15, done: false }, { t: "Connect your bank", m: 5, done: false }, { t: "Set your shipping", m: 10, done: false }];
    const left = el("p", { class: "px-card", role: "status" }), list = el("ul", { class: "px-list" });
    const draw = () => {
      const open = steps.filter((x) => !x.done);
      left.textContent = open.length ? `About ${open.reduce((a, x) => a + x.m, 0)} minutes left` : "All done. Open for business.";
      list.replaceChildren(...steps.map((x) => el("li", {}, x.done ? `✓ ${x.t}` : `${x.t}, ${x.m} min `, x.done ? null : btn("Done", () => { x.done = true; draw(); }, { "aria-label": `Mark done: ${x.t}` }))));
    };
    draw();
    return section("Your setup", left, list);
  },
  handoff: () => {
    const who = el("select", { "aria-label": "Send this step to" }, ...["Dana, the bookkeeper", "Lee, the web person"].map((x) => el("option", { value: x }, x)));
    const msg = status(), row = el("div", {});
    const ask = () => row.replaceChildren(who, btn("Send", () => { const to = (who as HTMLSelectElement).value.split(",")[0]!; row.replaceChildren(el("p", {}, `Waiting on ${to} `), btn("Remind", () => (msg.textContent = `Reminder sent to ${to} (simulated)`)), btn("Take it back", () => { msg.textContent = ""; ask(); })); msg.textContent = "Sent (simulated). Keep going with the rest."; }));
    ask();
    return section("Don't have the bank password?", row, msg);
  },
  resume: () => {
    const place = el("div", {});
    let note = "Ships from Ohio";
    const inside = () => { const box = el("input", { type: "text", value: note, "aria-label": "Shipping note" }); place.replaceChildren(box, " ", btn("Stop for today", () => { note = box.value; place.replaceChildren(el("p", {}, "See you later. Your place is saved. "), btn("Come back", inside)); })); };
    inside();
    return section("Shipping", place);
  },
  load: () => {
    const msg = status();
    return section("Load your products", btn("Load my-products.xls", () => (msg.textContent = "112 products loaded. 3 need a fix.")), msg);
  },
  explain: () => {
    const why = el("p", { class: "px-card", hidden: true }, "Row 47, Blue Mug. The price says \"ask Tom\". It has to be a number.");
    return section("3 need a fix", btn("What's wrong with row 47?", () => { why.hidden = !why.hidden; }), why);
  },
  fix: () => {
    const msg = status(), price = el("input", { type: "text", inputmode: "decimal", "aria-label": "Price for Blue Mug" });
    return section("Blue Mug", price, " ", btn("Save", () => (msg.textContent = /^\$?\d+(\.\d\d)?$/.test(price.value.trim()) ? "Row 47 loaded. The other 114 rows were left alone." : "A price is a number, like 12.50.")), msg);
  },
  one: () => {
    const msg = status(), pick = el("select", { "aria-label": "Your first product" }, ...["Blue Mug", "Red Mug"].map((x) => el("option", { value: x }, x)));
    return section("Start with one", pick, btn("Put it up", () => (msg.textContent = `${(pick as HTMLSelectElement).value} is for sale (simulated)`)), msg);
  },
  shopper: () => {
    const card = el("div", { class: "px-card", hidden: true }, el("strong", {}, "Blue Mug"), el("p", {}, "$12.50, plus $4 shipping"), el("p", {}, "Arrives in 3 to 5 days"));
    return section("Before it goes up", btn("See it as a shopper", () => { card.hidden = !card.hidden; }), card);
  },
  down: () => {
    const msg = status("Blue Mug is for sale");
    const b = btn("Take it down", () => { const up = b.textContent === "Take it down"; msg.textContent = up ? "Blue Mug is not for sale" : "Blue Mug is for sale"; b.textContent = up ? "Put it back up" : "Take it down"; });
    return section("Changed your mind?", b, msg);
  },
};

export const PHONE_FEATURES = Object.keys(features);
/** Builds the phone with exactly the features whose requirements were kept. */
export function buildPhone(keys: string[]): HTMLElement {
  return el("div", { class: "phone", role: "group", "aria-label": "Interactive prototype" }, el("div", { class: "phone-top" }, "Shelfmate (prototype)"), el("div", { class: "px-body" }, ...keys.map((k) => features[k]!())));
}
