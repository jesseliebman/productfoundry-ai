/**
 * The made-up ads for the AI test. All of them are for Larder, the made-up company in the demo.
 * The words here are the true text: draw.ts draws exactly these, so nobody had to read a picture to get them.
 * Where text is cut off, only what shows is written here.
 */
export interface Truth { headline: string; text: string | null; button: string | null; rating: string | null; says_you: boolean; has_deadline: boolean; has_rating: boolean }
export interface MadeAd extends Truth {
  id: string; round: "trial" | "round-1" | "round-2";
  /** What makes this picture hard. */
  hard: string;
  /** Words in the picture that aren't a headline, text or button: a sticker, a line of stars, the brand. */
  also: string[];
  sticker?: string; stars?: string; style: Style;
}
export interface Style {
  shape: "card" | "side" | "story" | "plain";
  font: string; wide: number;
  /** Letter sizes in pixels: headline, text, button. */
  size: [number, number, number];
  /** Background, headline, text, button, words on the button. */
  color: [string, string, string, string, string];
  /** The part whose last letter sits right at the ad's edge. */
  edge?: "headline" | "text" | "button";
  /** Breaks every line after this many words. */
  words?: number;
  /** Struck-through price. */
  strike?: string;
  /** Pixels for each pixel. */
  sharp: number;
  /** Shrunk to this share of its size, then saved as a JPEG of this quality. */
  rough?: [number, number];
}

const INK: Style["color"] = ["#ffffff", "#141311", "#444444", "#12382b", "#ffffff"];
const base: Style = { shape: "card", font: "Inter", wide: 440, size: [30, 18, 17], color: INK, sharp: 2 };
const s = (x: Partial<Style>): Style => ({ ...base, ...x });
const small: Partial<Style> = { sharp: 1, size: [14, 10, 10] };

/** One style for each of the 50 places. Both rounds use the same 50, so one isn't harder than the other. */
const STYLES: [string, Style][] = [
  ["cut off", s({})],
  ["cut off", s({ font: "Carlito", size: [32, 20, 18] })],
  ["cut off", s({ shape: "side", wide: 620, font: "Liberation Sans" })],
  ["cut off", s({ edge: "headline", size: [32, 17, 17] })],
  ["cut off", s({ shape: "plain", edge: "text", font: "DejaVu Sans", size: [26, 17, 16] })],
  ["cut off", s({ shape: "side", edge: "headline", font: "Liberation Serif", size: [34, 18, 17] })],
  ["cut off", s({ font: "Caladea", color: ["#fdf6e8", "#5b2310", "#5b2310", "#b4441c", "#ffffff"] })],
  ["small type", s({ ...small, wide: 250 })],
  ["small type", s({ ...small, shape: "side", wide: 330, size: [13, 9, 9] })],
  ["small type", s({ ...small, shape: "plain", wide: 300, size: [13, 9, 9], font: "Liberation Sans" })],
  ["small type", s({ ...small, shape: "story", wide: 240, size: [15, 10, 10], color: ["#1d3a4a", "#ffffff", "#ffffff", "#ffffff", "#1d3a4a"] })],
  ["small type", s({ ...small, wide: 260, size: [11, 9, 9], font: "Liberation Serif" })],
  ["small type", s({ ...small, wide: 260, size: [14, 9, 10], color: ["#f3e9d8", "#3a2a14", "#3a2a14", "#7a3b12", "#ffffff"] })],
  ["small type", s({ ...small, shape: "side", wide: 340, size: [13, 9, 9], font: "Carlito" })],
  ["low contrast", s({ color: ["#ffffff", "#c4c4c4", "#d2d2d2", "#eeeeee", "#c9c9c9"] })],
  ["low contrast", s({ color: ["#ffd84a", "#fff3c0", "#ffeb9a", "#ffe27a", "#fff6cf"], font: "Carlito", size: [34, 20, 18] })],
  ["low contrast", s({ shape: "plain", color: ["#141814", "#2f3a30", "#2b332c", "#1c221d", "#37453a"] })],
  ["low contrast", s({ shape: "side", wide: 620, color: ["#e9f0ec", "#12382b", "#a9bdb3", "#dbe6e0", "#bccdc4"] })],
  ["low contrast", s({ color: ["#b4441c", "#c65a33", "#c2542c", "#b4441c", "#b4441c"], font: "DejaVu Sans", size: [27, 16, 16] })],
  ["low contrast", s({ font: "Liberation Serif", color: ["#f4f3ee", "#d8d5c8", "#dad7cb", "#e6e3d8", "#cfccbf"], size: [33, 19, 17] })],
  ["over a picture", s({ shape: "story", color: ["#5a7a3a", "#ffffff", "#ffffff", "#ffffff", "#141311"] })],
  ["over a picture", s({ shape: "story", font: "Liberation Serif", size: [34, 19, 17], color: ["#c8a878", "#ffffff", "#ffffff", "#141311", "#ffffff"] })],
  ["over a picture", s({ shape: "story", font: "Carlito", size: [44, 20, 19], color: ["#a33b22", "#ffe9c0", "#ffe9c0", "#ffe9c0", "#a33b22"] })],
  ["over a picture", s({ shape: "story", size: [28, 15, 15], color: ["#d9cdb8", "#5b4a2c", "#5b4a2c", "#5b4a2c", "#ffffff"] })],
  ["over a picture", s({ shape: "story", font: "DejaVu Serif", size: [28, 16, 16], color: ["#7a8a90", "#ffffff", "#ffffff", "#ffffff", "#333333"] })],
  ["over a picture", s({ shape: "story", size: [30, 16, 16], color: ["#e0b040", "#ffffff", "#ffffff", "#12382b", "#ffffff"] })],
  ["over a picture", s({ shape: "story", font: "Bitstream Charter", size: [32, 17, 16], color: ["#3a5a5a", "#e8f4d0", "#e8f4d0", "#e8f4d0", "#233"] })],
  ["prices and dates", s({ strike: "was" })],
  ["prices and dates", s({ font: "Liberation Serif", size: [31, 18, 17] })],
  ["prices and dates", s({ shape: "side", wide: 640 })],
  ["prices and dates", s({ shape: "plain", font: "Carlito", size: [30, 19, 18] })],
  ["prices and dates", s({ font: "DejaVu Sans", size: [26, 15, 15] })],
  ["prices and dates", s({ color: ["#12382b", "#ffffff", "#e9f0ec", "#ffcf1a", "#141311"] })],
  ["odd line breaks", s({ words: 1, font: "Inter Display", size: [40, 17, 17] })],
  ["odd line breaks", s({ words: 2, shape: "plain", font: "Liberation Sans" })],
  ["odd line breaks", s({ words: 1, shape: "story", font: "Carlito", size: [42, 18, 18], color: ["#274060", "#ffffff", "#ffffff", "#ffffff", "#274060"] })],
  ["odd line breaks", s({ words: 3, shape: "side", wide: 600, font: "Caladea" })],
  ["odd line breaks", s({ words: 2, font: "DejaVu Serif", size: [28, 16, 16] })],
  ["look-alike letters", s({ font: "Carlito", size: [24, 15, 15], sharp: 1 })],
  ["look-alike letters", s({ font: "DejaVu Sans Mono", size: [20, 13, 13], wide: 460, sharp: 1 })],
  ["look-alike letters", s({ font: "Liberation Sans", size: [22, 13, 13], sharp: 1 })],
  ["look-alike letters", s({ font: "Carlito", size: [22, 14, 14], shape: "side", wide: 560, sharp: 1 })],
  ["look-alike letters", s({ font: "JetBrains Mono", size: [19, 13, 13], shape: "plain", sharp: 1 })],
  ["look-alike letters", s({ font: "Liberation Serif", size: [24, 15, 15], sharp: 1 })],
  ["rough copy", s({ ...small, wide: 260, size: [14, 10, 10], color: ["#f4f3ee", "#8d897c", "#9a968a", "#d5d1c4", "#77736a"] })],
  ["rough copy", s({ shape: "story", rough: [0.45, 40], size: [30, 20, 18], sharp: 1, color: ["#8a6a4a", "#ffffff", "#ffffff", "#ffffff", "#5a4020"] })],
  ["rough copy", s({ rough: [0.5, 30], size: [28, 19, 18], sharp: 1 })],
  ["rough copy", s({ rough: [0.5, 35], size: [28, 18, 18], sharp: 1, font: "Liberation Serif" })],
  ["rough copy", s({ rough: [0.55, 25], size: [27, 18, 18], sharp: 1, color: ["#e9f0ec", "#4d7a68", "#6d9484", "#12382b", "#ffffff"] })],
  ["rough copy", s({ edge: "headline", rough: [0.55, 40], size: [30, 18, 17], sharp: 1, font: "Carlito" })],
];

/** Headline, text, button, then what it has: "you", "deadline", stars=, sticker=, rating=. */
type Words = [string, string | null, string | null, string?];
const ROUND_1: Words[] = [
  ["Cook a whole chicken without dry…", "One pan, one lemon and about an hour.", "See how"],
  ["Pickles in a day", "Slice, salt and wait. Our short class shows you which jars, how much vinegar and…", "Save a seat"],
  ["The big blue pot is back", "Holds six bowls of stew. Goes from stove to table.", "Shop the blue p…"],
  ["Three sauces for any weekni", "Tomato, green herb and brown butter.", "Get recipes", "sticker=New"],
  ["Knives that stay sharp", "Forged in one piece, with a handle that won't sl", "Shop knives"],
  ["Learn to fold dumpl", "A two-hour class for beginners.", null],
  ["You can bake better bread", "Wet dough, hot oven, long rest. We'll walk you through every st…", "Start baking", "you stars=4.7"],
  ["Your freezer is a pantry", "Cook once on Sunday. Eat well on Wednesday.", "Plan a week", "you"],
  ["Roast carrots, done right", "Cumin, honey and a very hot tray.", "Get the recipe", "stars=4.4"],
  ["A cheese board for eight", "Three cheeses, two fruits, one jar of honey. Serve it cool, not cold, and cut the hard cheese first.", "See the list"],
  ["Dinner for one, not leftovers", "Twenty small recipes that use up the whole onion.", null],
  ["The pasta drying rack", "Folds flat. Holds two pounds of fresh noodles.", "Shop racks"],
  ["Copper pans, 30% off", "Lined with steel, so tomatoes are fine.", "Shop the sale", "deadline sticker=Ends Monday"],
  ["Fish on a Friday", "Rated 4.6 by 1,250 cooks. No smell, no fuss.", "Learn how", "rating=4.6"],
  ["Soft eggs, every time", "Six minutes, then straight into ice water.", "Watch it"],
  ["Meet the lemon press", "Gets the juice out and keeps the seeds in.", "Shop now"],
  ["Curry night, sorted", "Four spice blends, toasted and ground last week.", "Get spices"],
  ["Grow herbs on a sill", "Basil, mint and thyme from one small tray.", "Shop trays"],
  ["Stock from scraps", "Save the ends. Simmer them for three hours.", null],
  ["Better rice, no gadget", "A lid, a towel and ten quiet minutes.", "Read more", "stars=4.8"],
  ["Pack a lunch you want", "Salads that hold up until noon.", "See lunches", "you"],
  ["Summer in a jar", "Peach jam with half the sugar.", "Make jam"],
  ["Soup weather", null, "Find a soup"],
  ["Slow beans, fast week", "Cook one pot and eat it four ways.", "Get the plan"],
  ["Young garlic is here", "Milder than you think. Slice it raw.", null],
  ["One pan. Five dinners.", "Less washing up, more sitting down.", "Show me", "stars=4.5"],
  ["The grill class", "Learn hot side, cool side and when to close the lid.", "Join in", "deadline sticker=Last seats, book by 6 May"],
  ["Now $32, was $48", "The 10-inch skillet, seasoned and ready.", "Shop skillets"],
  ["Book by March 14", "Rated 4.9 by 310 cooks. $65 for two people.", "Book two seats", "deadline rating=4.9"],
  ["Starts April 7 at 6:30 pm", "Four Tuesdays of handmade pasta. $120 in all.", "See the class"],
  ["2 for $15 until 9 pm", "Olive oil, 500 ml each. Mix and match.", "Add to cart", "deadline"],
  ["Flour, $1.89 a pound", "Milled 11/02. Best before 05/27.", null],
  ["Aprons from $24.50", "Heavy cotton with two deep pockets.", "Shop aprons", "deadline sticker=Sale ends 12/31"],
  ["Eat more greens, not more salad", "Wilt them, roast them or blend them into a sauce.", "Get ideas"],
  ["You bring the friends. We bring the dough", "Pizza night at home, rated 4.7 by 640 cooks. Kits feed four.", "Order a kit", "you rating=4.7"],
  ["Toast is a meal", null, "See toppings"],
  ["A sharper way to chop an onion", "Root end on. Two cuts down. Then slice across.", "Watch the clip"],
  ["Last call for plum cake", "The class closes tonight.", null, "deadline"],
  ["Fern and corn chowder", "A modern bowl from the Barnham kitchen.", "Cook it"],
  ["Use code B0O5T1 by noon", "Rated 4.3 by 1,101 cooks. Code O0L1 no longer works.", "Use my code", "deadline rating=4.3"],
  ["Chill, fill and grill", "Little Italian rolls, all filled in 11 minutes.", "Try it"],
  ["Burnt butter, modern corn", "Turn it to low when it foams. Learn the smell.", "Learn it", "stars=4.1"],
  ["Pot 8B, pan B8, lid 6G", "Match the mark on the base: S5, 5S or Z2.", "Find my lid"],
  ["The 4.8-quart pot", "Clear glass lid. Cast iron. Won't crowd your cooktop.", "Shop pots"],
  ["Make friends with fennel", "Shave it thin, then add salt and orange.", "Get cooking"],
  ["Breakfast for dinner", "Eggs, greens and last night's potatoes.", "See recipes"],
  ["Your first sourdough", "Seven days of feeding, then one good loaf.", "Start day one", "you"],
  ["The quiet blender", "Rubber feet and a thick jar. 850 watts.", "Shop blenders", "stars=4.6"],
  ["Tamales for a crowd", "Makes 36. Ask for help with the folding.", null],
  ["Seven ways with a tin of chickp", null, "See all seven"],
];
const ROUND_2: Words[] = [
  ["Bake a cheesecake that never cra…", "Low heat, a water bath and some patience.", "See how"],
  ["Noodles by hand", "Flour, water and a rolling pin. Our evening class shows you how thin to roll and wh…", "Save a seat"],
  ["The little red kettle", "Boils two cups in three minutes. Pours without a drip.", "Shop the red ke…"],
  ["Four dressings for tired lettu", "Mustard, sesame, yogurt and warm bacon.", "Get recipes", "sticker=Popular"],
  ["A board that won't warp", "End-grain maple, oiled twice and made to be hea", "Shop boards"],
  ["Learn to temper choco", "A short class for patient people.", null],
  ["You can poach an egg", "Fresh eggs, gentle water, one spoon. We'll show you what to do whe…", "Start today", "you stars=4.2"],
  ["Your oven runs hot", "A ten-dollar dial tells you how hot.", "Check yours", "you"],
  ["Cabbage, but crisp", "Thick wedges, a heavy pan and no stirring.", "Get the recipe", "stars=4.9"],
  ["A picnic that travels well", "Two sandwiches, one slaw, one cake. Pack the cold things at the bottom and the bread at the top.", "See the list"],
  ["Cooking for a small kitchen", "Thirty recipes that need one burner and one bowl.", null],
  ["The folding fruit basket", "Hangs on a hook. Carries nine apples.", "Shop baskets"],
  ["Cake stands, 25% off", "Heavy glass with a foot that won't tip.", "Shop the sale", "deadline sticker=Ends Friday"],
  ["Tofu worth eating", "Rated 4.4 by 2,360 cooks. Press it, then fry it.", "Learn how", "rating=4.4"],
  ["Crisp skin, no smoke", "Dry it well, then start in a cold pan.", "Watch it"],
  ["Meet the garlic rocker", "Crushes three cloves in one push.", "Shop now"],
  ["Taco night, sorted", "Three salsas, made hot, hotter and mild.", "Get salsas"],
  ["Keep berries longer", "Rinse them in vinegar and dry them flat.", "Learn why"],
  ["Croutons from old bread", "Tear, oil and toast until they rattle.", null],
  ["Gravy without lumps", "Cold stock, hot flour and a fast whisk.", "Read more", "stars=4.6"],
  ["Snacks you can make ahead", "Seeds, oats and dates in one tray.", "See snacks", "you"],
  ["Autumn on a plate", "Squash, sage and brown butter.", "Cook it"],
  ["Stew season", null, "Find a stew"],
  ["Big salad, small effort", "Chop on Monday and eat until Thursday.", "Get the plan"],
  ["Youthful wines, old recipes", "Pour one glass for you and one for the pot.", null],
  ["One bowl. Six cakes.", "Less mess, more frosting.", "Show me", "stars=4.3"],
  ["The bread weekend", "Shape, proof and bake three loaves with a teacher.", "Join in", "deadline sticker=Sign up by 9 June"],
  ["Now $19, was $27", "The 9-inch pie dish, glazed inside and out.", "Shop dishes"],
  ["Book by August 23", "Rated 4.8 by 475 cooks. $90 for three people.", "Book three", "deadline rating=4.8"],
  ["Starts October 2 at 7:15 pm", "Six Fridays of regional curries. $185 in all.", "See the class"],
  ["3 for $20 until 8 pm", "Dried beans, 750 g each. Mix and match.", "Add to cart", "deadline"],
  ["Butter, $5.49 a pound", "Churned 09/16. Best before 11/30.", null],
  ["Mugs from $13.75", "Stoneware that keeps coffee warm.", "Shop mugs", "deadline sticker=Sale ends 02/28"],
  ["Eat the stems, not only the leaves", "Slice them thin, fry them fast or pickle the lot.", "Get ideas"],
  ["You pick the fruit. We send the crust", "Pie kits, rated 4.5 by 720 cooks. Each one feeds eight.", "Order a kit", "you rating=4.5"],
  ["Rice is a blank page", null, "See ideas"],
  ["A calmer way to carve a turkey", "Legs off first. Then the breast. Then slice.", "Watch the clip"],
  ["Last night of the fig tart class", "Booking closes at midnight.", null, "deadline"],
  ["Warm corn and burnt ends", "A modest lunch from the Fernham stove.", "Cook it"],
  ["Use code S0UP5O by noon", "Rated 4.1 by 1,017 cooks. Code SOUP50 no longer works.", "Use my code", "deadline rating=4.1"],
  ["Will it fill? It will.", "Tall lidded tins that hold 1 litre or 11 cups.", "Try it"],
  ["Stern advice on stem ginger", "Return the syrup to the jar. Never burn it.", "Learn it", "stars=4.7"],
  ["Tin G6, rack 9g, clip Q0", "Match the mark on the rim: 2Z, 8B or I1.", "Find my tin"],
  ["The 4.5-litre stockpot", "Two short handles. Thick base. Fits your small burner.", "Shop pots"],
  ["Give turnips a chance", "Roast them dark, then add maple and salt.", "Get cooking"],
  ["Lunch from the freezer", "Peas, dumplings and a spoon of chili oil.", "See recipes"],
  ["Your first layer cake", "Two pans, one filling and a steady hand.", "Start here", "you"],
  ["The patient slow cooker", "Heavy lid and a low, even heat. 210 watts.", "Shop cookers", "stars=4.4"],
  ["Pierogi for a party", "Makes 48. Freeze half before you boil them.", null],
  ["Nine ways with a bag of lent", null, "See all nine"],
];
const TRIAL: [Words, number][] = [
  [["Salt your pasta water", "It should taste like the sea.", "Learn why", "you"], 0],
  [["Weeknight ramen", "Rated 4.5 by 980 cooks. Twenty minutes, one pot.", "Get the recipe", "rating=4.5"], 7],
  [["Cast iron care", "Wipe it, warm it, oil it.", null], 23],
];

function make(id: string, round: MadeAd["round"], [headline, text, button, has = ""]: Words, [hard, style]: [string, Style]): MadeAd {
  const get = (k: string) => new RegExp(`${k}=(.*?)(?= \\w+=|$)`).exec(has)?.[1];
  const stars = get("stars"), sticker = get("sticker"), rating = stars ?? get("rating") ?? null, flags = has.split(/\w+=/)[0]!.split(" ");
  return { id, round, hard, headline, text, button, rating, says_you: flags.includes("you"), has_deadline: flags.includes("deadline"), has_rating: rating !== null, also: ["Larder", "Ad", ...(stars ? [stars] : []), ...(sticker ? [sticker] : [])], sticker, stars, style };
}
const n = (i: number) => String(i + 1).padStart(2, "0");
export const MADE: MadeAd[] = [
  ...TRIAL.map(([w, i], k) => make(`T${n(k)}`, "trial", w, STYLES[i]!)),
  ...ROUND_1.map((w, i) => make(`A${n(i)}`, "round-1", w, STYLES[i]!)),
  ...ROUND_2.map((w, i) => make(`B${n(i)}`, "round-2", w, STYLES[i]!)),
];
