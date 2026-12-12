import type { Stage } from "../api/types";

export interface StageInfo {
  key: Stage;
  label: string;
  probability: number;
  color: string;
  ink: string;
}

const midnight = "var(--color-midnight)";

// Stages in pipeline order, with their usual probabilities
export const STAGES: StageInfo[] = [
  { key: "new", label: "New", probability: 10, color: "var(--color-sea)", ink: midnight },
  {
    key: "qualified",
    label: "Qualified",
    probability: 25,
    color: "var(--color-marigold)",
    ink: midnight,
  },
  {
    key: "proposal",
    label: "Proposal",
    probability: 50,
    color: "var(--color-coral)",
    ink: midnight,
  },
  {
    key: "negotiation",
    label: "Negotiation",
    probability: 75,
    color: "var(--color-cerulean)",
    ink: "var(--color-on-cerulean)",
  },
  {
    key: "won",
    label: "Won",
    probability: 100,
    color: "var(--color-violet)",
    ink: "var(--color-white)",
  },
  {
    key: "lost",
    label: "Lost",
    probability: 0,
    color: "var(--color-lost)",
    ink: "var(--color-on-lost)",
  },
];

export const stageInfo = (stage: Stage) => STAGES.find((s) => s.key === stage)!;

export const stageOrder = (stage: Stage) => STAGES.findIndex((s) => s.key === stage);

export const isClosed = (stage: Stage) => stage === "won" || stage === "lost";

export const OPEN_STAGES = STAGES.filter((s) => !isClosed(s.key));
