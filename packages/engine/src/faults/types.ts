export type FaultCategory = "collection" | "application" | "update" | "compliance" | "osd" | "client";
export type Difficulty = "easy" | "medium" | "hard";

export interface FaultFacts {
  [key: string]: unknown;
}

export interface Fault {
  id: string;
  name: string;
  category: FaultCategory;
  difficulty: Difficulty;
  symptom: string;
  description: string;
  hints: string[];
  verify: (facts: FaultFacts) => boolean;
}