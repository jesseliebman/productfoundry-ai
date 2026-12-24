import type { Scenario } from "../../src/core/types";

/**
 * The prototype's own scenario. The live app keeps its own in src/data/scenario.ts; the prototype's build and tests
 * swap this one in, so the live app's rules run on it unchanged. Shelfmate is fictional and every number is invented.
 */
export const scenario: Scenario = {
  product: "Shelfmate",
  brief: "Too many people start a free trial and quit before they finish setup. Fix it this quarter.",
  statements: [
    { id: "S01", text: "8 of the 12 sellers we watched needed three or more other websites open to finish setup.", kind: "evidence", sourceType: "observation", source: "Setup sessions we watched (12 sellers)", aiSuggestion: "evidence", aiNote: "Counted from watched sessions." },
    { id: "S02", text: "41 people wrote to support last quarter because their product list would not load.", kind: "evidence", sourceType: "observation", source: "Support ticket tags, last quarter", aiSuggestion: "evidence", aiNote: "Counted from ticket data." },
    { id: "S03", text: "58% of the people who quit stopped at a step that needed something from somebody else.", kind: "evidence", sourceType: "observation", source: "Setup records, last quarter", aiSuggestion: "evidence", aiNote: "Measured in the product." },
    { id: "S04", text: "22% of trials end before a single product is up for sale.", kind: "evidence", sourceType: "observation", source: "Trial records, last quarter", aiSuggestion: "evidence", aiNote: "Measured in the product. The cause is not recorded." },
    { id: "S05", text: "Setup takes too long, which is why people quit.", kind: "assumption", sourceType: "opinion", source: "Raised in three leadership meetings", aiSuggestion: "evidence", aiNote: "Frequently repeated across the organization." },
    { id: "S06", text: "Sellers know who in their shop has each password.", kind: "assumption", sourceType: "none", source: "No source found", aiSuggestion: "assumption", aiNote: "No supporting data located." },
    { id: "S07", text: "If sellers can see every step, and hand one to somebody else, more of them will finish.", kind: "hypothesis", sourceType: "none", source: "Testable claim", aiSuggestion: "hypothesis", aiNote: "A prediction that can be tested." },
    { id: "S08", text: "If we point at the exact row that is wrong, sellers will fix it and keep going.", kind: "hypothesis", sourceType: "none", source: "Testable claim", aiSuggestion: "hypothesis", aiNote: "A prediction that can be tested." },
    { id: "S09", text: "If sellers see one product for sale on day one, they will stay to add the rest.", kind: "hypothesis", sourceType: "none", source: "Testable claim", aiSuggestion: "hypothesis", aiNote: "A prediction that can be tested." },
    { id: "S10", text: "A competitor is about to do setup for people, free.", kind: "assumption", sourceType: "opinion", source: "Sales team impression", aiSuggestion: "assumption", aiNote: "Opinion without a cited source." },
    { id: "S11", text: "31% of the people who quit said they had no idea how much was left.", kind: "evidence", sourceType: "observation", source: "Goodbye survey (240 people)", aiSuggestion: "evidence", aiNote: "Survey result with a stated sample." },
    { id: "S12", text: "One product can go up for sale before taxes and shipping are set up.", kind: "assumption", sourceType: "estimate", source: "Engineering estimate, unverified", aiSuggestion: "assumption", aiNote: "An estimate that has not been checked." },
    { id: "S13", text: "5 of 9 sellers we interviewed gave up after the same list failed twice.", kind: "evidence", sourceType: "observation", source: "Interviews (9 sellers)", aiSuggestion: "evidence", aiNote: "Counted observation from interviews." },
    { id: "S14", text: "27% of the people who quit said they never saw it do anything for them.", kind: "evidence", sourceType: "observation", source: "Goodbye survey (240 people)", aiSuggestion: "evidence", aiNote: "Survey result with a stated sample." },
  ],
  framings: [
    { id: "F1", statement: "Sellers quit setup because they can't see how much is left, and they get stuck waiting on somebody else.", why: "Setup records, watched sessions and the goodbye survey all point the same way.", supports: ["S01", "S03", "S11"], reliesOn: ["S07"], against: { id: "S03", still: "Seeing what's left won't fix that." } },
    { id: "F2", statement: "Sellers quit setup because their product list won't load, and nothing tells them why.", why: "Support tickets and interviews both show people stuck on the same step.", supports: ["S02", "S13"], reliesOn: ["S08"], against: { id: "S03", still: "A list that loads won't fix that." } },
    { id: "F3", statement: "Sellers quit setup because they do all the work before they see anything for sale.", why: "Trials end with nothing up for sale, and people say they never saw it work.", supports: ["S04", "S14"], reliesOn: ["S09", "S12"], against: { id: "S03", still: "One product up won't fix that." } },
  ],
  options: [
    {
      id: "O1",
      name: "Setup map",
      summary: "One page that shows every step.",
      benefits: ["Shows how much is left", "Gets stuck steps to the right person", "Small build"],
      costs: ["Step times need upkeep", "It does not make any single step shorter"],
      effort: "medium",
      reach: "medium",
      fit: { F1: "strong", F2: "weak", F3: "weak" },
      reliesOn: ["S06", "S07"],
      risks: [
        { id: "O1-K1", text: "Seeing nine steps at once could scare people off.", mitigation: "Lead with the time left, and fold away the steps that are done." },
        { id: "O1-K2", text: "The person who gets handed a step may ignore the email.", mitigation: "Show the step as waiting, with a Remind button, so the seller knows where it is." },
      ],
      requirements: [
        { id: "O1-R1", title: "See every step", text: "A seller can see every setup step, how long each one takes, and how much time is left.", without: "Sellers still can't see how much is left.", main: true, evidence: ["S01", "S11"], feature: "map", criteria: [{ id: "O1-R1-A1", given: "a new trial", when: "the seller opens setup", then: "every step shows its time, and the total time left is at the top" }] },
        { id: "O1-R2", title: "Hand a step to somebody", text: "A seller can send one step to the person who has the password, and keep going with the rest.", without: "Sellers still get stuck waiting on somebody else.", evidence: ["S03"], feature: "handoff", criteria: [{ id: "O1-R2-A1", given: "a step that needs a password the seller doesn't have", when: "the seller picks a person and selects Send", then: "the step shows that person's name and the seller can keep going" }, { id: "O1-R2-A2", given: "a step that was handed over", when: "the seller opens setup", then: "the step is listed as waiting, with a Remind button" }] },
        { id: "O1-R3", title: "Stop and come back", text: "A seller can stop in the middle of setup and come back to the same place.", without: "Sellers still have to finish in one sitting.", evidence: ["S01"], feature: "resume", criteria: [{ id: "O1-R3-A1", given: "a half-finished step", when: "the seller leaves and comes back", then: "setup opens on that step with everything still typed in" }] },
      ],
    },
    {
      id: "O2",
      name: "Product list fixer",
      summary: "Load a list. See exactly what to fix.",
      benefits: ["Goes straight at the step people write in about", "Cuts support tickets", "Helps every time a list changes"],
      costs: ["Every shop's list is messy", "The rules need upkeep as stores change theirs"],
      effort: "high",
      reach: "high",
      fit: { F1: "weak", F2: "strong", F3: "partial" },
      reliesOn: ["S08"],
      risks: [
        { id: "O2-K1", text: "A wrong fix could put the wrong price on a product.", mitigation: "Suggest fixes, never apply a price change without the seller saying yes." },
        { id: "O2-K2", text: "A long list of mistakes could feel worse than one error message.", mitigation: "Show the three fixes that clear the most rows first." },
      ],
      requirements: [
        { id: "O2-R1", title: "Load the good rows", text: "The rows that are fine load right away, even when others are not.", without: "One bad row still stops the whole list.", main: true, evidence: ["S02", "S13"], feature: "load", criteria: [{ id: "O2-R1-A1", given: "a list with some bad rows", when: "the seller loads it", then: "the good rows load and the bad ones are counted" }] },
        { id: "O2-R2", title: "Say what is wrong in plain words", text: "Each mistake names the row, the problem and the fix.", without: "Sellers still aren't told what's wrong.", evidence: ["S13"], feature: "explain", criteria: [{ id: "O2-R2-A1", given: "a row that did not load", when: "the seller opens it", then: "it says which product, what is wrong and what to change" }] },
        { id: "O2-R3", title: "Fix it without starting over", text: "A seller can fix one row in place, without loading the list again.", without: "One mistake still means loading the whole list again.", evidence: ["S02"], feature: "fix", criteria: [{ id: "O2-R3-A1", given: "a row with a missing price", when: "the seller types a price and selects Save", then: "that row loads and the rest of the list is untouched" }] },
      ],
    },
    {
      id: "O3",
      name: "One-product start",
      summary: "Get one product up for sale on day one.",
      benefits: ["Sellers see it work the first day", "Setup has a reason", "Useful in every sales demo"],
      costs: ["Needs safe default settings", "A bad first product could sour the trial"],
      effort: "medium",
      reach: "high",
      fit: { F1: "weak", F2: "partial", F3: "strong" },
      reliesOn: ["S09", "S12"],
      risks: [
        { id: "O3-K1", text: "A default setting could charge the wrong shipping.", mitigation: "Show the settings before the product goes up, and make the seller say yes." },
        { id: "O3-K2", text: "Sellers may stop at one product.", mitigation: "Show what the next step adds as soon as the first product is up." },
      ],
      requirements: [
        { id: "O3-R1", title: "Pick one product", text: "A seller can choose one product and put it up for sale before the rest of setup.", without: "Sellers still don't get anything up for sale on the first day.", main: true, evidence: ["S04", "S14"], feature: "one", criteria: [{ id: "O3-R1-A1", given: "a new trial", when: "the seller picks a product and selects Put it up", then: "that product is marked for sale" }] },
        { id: "O3-R2", title: "See what a shopper sees", text: "A seller can see the product the way a shopper will, before it goes up.", without: "Sellers still can't check a product before shoppers see it.", evidence: ["S14"], feature: "shopper", criteria: [{ id: "O3-R2-A1", given: "a chosen product", when: "the seller selects See it as a shopper", then: "the photo, price and shipping show the way a shopper sees them" }] },
        { id: "O3-R3", title: "Take it down", text: "A seller can take the product down in one step.", without: "Sellers still have no quick way to undo a mistake.", evidence: ["S04"], feature: "down", criteria: [{ id: "O3-R3-A1", given: "a product that is up for sale", when: "the seller selects Take it down", then: "it stops being for sale right away" }] },
      ],
    },
    {
      id: "O4",
      name: "Two-week test",
      test: { of: 20, rate: "38%", today: 8, build: 13, again: 10, shows: "20 sellers can show what stops people.", limit: "They can't prove a small gain.", caution: "Helping by hand may push the count up." },
      summary: "Help 20 sellers. Count who finishes.",
      benefits: ["Shows which problem really stops people", "Costs two weeks, not a big build"],
      costs: ["Takes one person two weeks", "It only helps the 20 sellers in it"],
      effort: "low",
      reach: "low",
      fit: { F1: "partial", F2: "partial", F3: "partial" },
      reliesOn: [],
      risks: [
        { id: "O4-K1", text: "Twenty sellers may not be like everybody else.", mitigation: "Take the next 20 who sign up, not the 20 who are easiest to reach." },
        { id: "O4-K2", text: "Helping by hand could make setup look better than it is.", mitigation: "Write down every time somebody had to step in." },
      ],
      requirements: [
        { id: "O4-R1", title: "Do setup together", text: "A new seller can pick a time to do setup with somebody from the team.", without: "Nobody watches what happens, so you only know what sellers tell you.", evidence: ["S01", "S02"], feature: "together", criteria: [{ id: "O4-R1-A1", given: "a new trial", when: "the seller picks a time and selects Book it", then: "the time is booked and setup waits until then" }] },
        { id: "O4-R2", title: "Write down what stopped them", text: "The helper can mark what stopped each seller.", without: "You still won't know which problem stops people.", evidence: ["S03", "S13", "S14"], feature: "stopped", criteria: [{ id: "O4-R2-A1", given: "a seller who got stuck", when: "the helper picks what stopped them", then: "that reason goes up by one" }] },
        { id: "O4-R3", title: "Count who finishes", text: "The team can see how many of the 20 sellers finished setup.", without: "You still won't know if any of it helped.", main: true, evidence: ["S04", "S11"], feature: "tally", criteria: [{ id: "O4-R3-A1", given: "a seller in the test", when: "the helper marks them finished", then: "the count goes up by one, out of 20" }] },
      ],
    },
  ],
  outcome: { id: "S15", text: "38% of the people who start a free trial finish setup.", kind: "evidence", sourceType: "observation", source: "Trial records, last quarter", aiSuggestion: "evidence", aiNote: "Measured in the product." },
};
