import { scenario } from "../data/scenario";
import type { Framing, Option, Scenario, Statement } from "./types";

/**
 * Seam for AI-drafted content. The MVP ships only the simulated implementation (deterministic scenario
 * content, labeled as simulated in the UI). A model-backed Drafter could replace it; everything the visitor
 * does with the drafts (accept, modify, reject, validate, export) is unchanged.
 */
export interface Drafter {
  readonly label: string;
  readonly live: boolean;
  statements(): Statement[];
  framings(): Framing[];
  options(): Option[];
}

export const SimulatedDrafter = (sc: Scenario = scenario): Drafter => ({
  label: "Simulated AI draft",
  live: false,
  statements: () => sc.statements,
  framings: () => sc.framings,
  options: () => sc.options,
});
