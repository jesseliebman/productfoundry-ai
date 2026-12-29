/** Larder is a made-up recipe app that shows ads for its own classes and kitchen gear. Every word and number here is invented. */
export const COMPANY = "Larder";

/** The sheet everybody worked from. It knew everything about an ad except what the ad said. */
export const COLUMNS = 40;

/** How long the sheet's views took to come in. Made up, like the rest. It turns the size of a test into weeks. */
export const WEEKS_IN_SHEET = 6;

export interface Ad {
  id: string; name: string; headline: string; body: string; button: string;
  /** What the words do, as the simulated AI sorted them. */
  you: boolean; deadline: boolean; rating: boolean;
  views: number; clicks: number; signups: number;
  /** The same ad, run with a headline that says "you". Nothing else about it is different. */
  twin?: string;
}
const ad = (id: string, name: string, [headline, body, button]: [string, string, string], traits: string, views: number, clicks: number, signups: number, twin?: string): Ad =>
  ({ id, name, headline, body, button, you: traits.includes("you"), deadline: traits.includes("deadline"), rating: traits.includes("rating"), views, clicks, signups, twin });

const SOUP = ["A live class for a cold week. Cook along at home.", "Save a seat"] as const;
const MEALS = ["Rated 4.8 by 2,000 cooks. Five meals, one shopping list.", "See the plan"] as const;

export const ADS: Ad[] = [
  ad("A01", "Knife set", ["Save 20% on a knife set", "Chef, paring and bread knives, sharp out of the box and ready for tonight.", "Shop knives"], "", 90_000, 1_080, 27),
  ad("A02", "Soup class", ["Learn 3 soups in an hour", ...SOUP], "", 20_000, 300, 8, "A03"),
  ad("A03", "Soup class, version 2", ["You'll learn 3 soups in an hour", ...SOUP], "you", 20_000, 520, 13),
  ad("A04", "Meal plan", ["Dinner planned for the week", ...MEALS], "rating", 25_000, 400, 20, "A05"),
  ad("A05", "Meal plan, version 2", ["Dinner planned for your week", ...MEALS], "you rating", 25_000, 725, 36),
  ad("A06", "Holiday pies", ["Bake the pie they'll ask about", "Rated 4.9 by 800 cooks. The last class is Thursday.", "Join the class"], "deadline rating", 20_000, 1_920, 96),
  ad("A07", "Pan sale", ["Pans are 15% off", "The sale ends Sunday night.", "Shop pans"], "deadline", 30_000, 390, 9),
  ad("A08", "Spice box", ["Last day for the spice box", "Twelve small jars, enough for a winter of stews, curries and roasts.", "Get the box"], "deadline", 20_000, 300, 8),
  ad("A09", "Bread course", ["You make soup. Now bake the loaf", "Four short lessons, starting with flour and water.", "Start baking"], "you", 30_000, 690, 17),
  ad("A10", "Grocery delivery", ["Skip the store this week", "Groceries for any recipe, sent to the door.", "Try delivery"], "", 40_000, 520, 13),
  ad("A11", "Kids' cooking", ["You cook for four. Get some help", "Six recipes with no sharp knives, and only one pan to wash after.", "See recipes"], "you", 18_000, 486, 12),
  ad("A12", "Wine pairing", ["What to pour with dinner", "A short guide, rated 4.7 by 900 cooks.", "Get the guide"], "rating", 22_000, 330, 17),
  // The sheet says these two are live. Nobody has ever seen them.
  ad("A13", "Cake tins", ["Three tins, every cake", "Round, square and loaf.", "Shop all the cake tins"], "", 0, 0, 0),
  ad("A14", "Tea class", ["Learn to blend tea", "A slow hour with six teas.", "Save a seat"], "", 0, 0, 0),
];

/** The standards: the longest text that fits in each spot. Too long a headline or text is cut off. Too long a button and the app won't show the ad. */
export const LIMITS = { headline: 32, body: 60, button: 14 } as const;
/** The ad the visitor watches being read. Also the most seen, so it's the first one to test. */
export const SAMPLE = "A01";
/**
 * New words for that ad, written in advance and held to the same standards. Each one is the old headline with one thing added.
 * The text is fixed in both versions, so a test compares only the headline. The sheet has no rating for this ad, so that one is a blank.
 */
export const FIXED_BODY = "Chef, paring and bread knives, ready for tonight.";
export const HEADLINES = { you: "You save 20% on a knife set", deadline: "Save 20% on a knife set today", rating: "Save 20% on a [?]-star knife set" } as const;
