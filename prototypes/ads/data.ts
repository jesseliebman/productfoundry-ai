/** Larder is a made-up recipe app that shows ads for its own classes and kitchen gear. Every word and number here is invented. */
export const COMPANY = "Larder";

export interface Ad {
  id: string; name: string; headline: string; body: string; button: string;
  picture: boolean; deadline: boolean; page: boolean;
  views: number; taps: number; signups: number;
  /** The same ad, run with the picture. Nothing else about it is different. */
  twin?: string;
}
const ad = (id: string, name: string, [headline, body, button]: [string, string, string], traits: string, views: number, taps: number, signups: number, twin?: string): Ad =>
  ({ id, name, headline, body, button, picture: traits.includes("picture"), deadline: traits.includes("deadline"), page: traits.includes("page"), views, taps, signups, twin });

const SOUP: [string, string, string] = ["Learn three soups in an hour", "A live class for a cold week. Cook along at home.", "Save a seat"];
const MEALS: [string, string, string] = ["Dinner planned for the week", "Five meals and one shopping list, picked for you.", "See the plan"];

export const ADS: Ad[] = [
  ad("A01", "Knife set", ["Save 20% on a knife set", "Chef, paring and bread knives, sharp out of the box and ready for tonight.", "Shop knives"], "", 90_000, 1_080, 27),
  ad("A02", "Soup class", SOUP, "", 20_000, 300, 8, "A03"),
  ad("A03", "Soup class, with a picture", SOUP, "picture", 20_000, 520, 13),
  ad("A04", "Meal plan", MEALS, "page", 25_000, 400, 20, "A05"),
  ad("A05", "Meal plan, with a picture", MEALS, "picture page", 25_000, 725, 36),
  ad("A06", "Holiday pies", ["Bake the pie they'll ask about", "The holiday pie class ends Thursday.", "Join the class"], "deadline page", 20_000, 1_920, 96),
  ad("A07", "Pan sale", ["Pans are 15% off", "The sale ends Sunday night.", "Shop pans"], "deadline", 30_000, 390, 9),
  ad("A08", "Spice box", ["Last day for the spice box", "Twelve small jars, enough for a winter of stews, curries and roasts.", "Get the box"], "deadline", 20_000, 300, 8),
  ad("A09", "Bread course", ["Bake your first real loaf", "Four short lessons, starting with flour and water.", "Start baking"], "picture", 30_000, 690, 17),
  ad("A10", "Grocery delivery", ["Skip the store this week", "We send the groceries for any recipe you save.", "Try delivery"], "", 40_000, 520, 13),
  ad("A11", "Kids' cooking", ["Let the kids make dinner", "Six recipes with no sharp knives, and only one pan to wash after.", "See recipes"], "picture", 18_000, 486, 12),
  ad("A12", "Wine pairing", ["What to pour with what you made", "A short guide for any recipe.", "Get the guide"], "page", 22_000, 330, 17),
];

/** The longest text that fits in each spot. Anything longer is cut off on a phone. */
export const LIMITS = { headline: 32, body: 60, button: 14 } as const;
/** The ad the visitor checks, and what the simulated AI got wrong when it read it. */
export const SAMPLE = "A01";
export const MISREAD = { field: "headline", said: "Save 70% on a knife set" } as const;
