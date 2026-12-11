import type { Stage } from "../api/types";

export interface StageInfo {
  key: Stage;
  label: string;
  probability: number;
  color: string;
  ink: string;
}

const dark = "#073b4c";

// Stages in pipeline order, with their usual probabilities
export const STAGES: StageInfo[] = [
  { key: "new", label: "New", probability: 10, color: "#06d6a0", ink: dark },
  { key: "qualified", label: "Qualified", probability: 25, color: "#ffc145", ink: dark },
  { key: "proposal", label: "Proposal", probability: 50, color: "#f78c6b", ink: dark },
  { key: "negotiation", label: "Negotiation", probability: 75, color: "#118ab2", ink: "#ffffff" },
  { key: "won", label: "Won", probability: 100, color: "#7b5ea7", ink: "#ffffff" },
  { key: "lost", label: "Lost", probability: 0, color: "#8a9ba2", ink: dark },
];

export const stageInfo = (stage: Stage) => STAGES.find((s) => s.key === stage)!;

export const stageOrder = (stage: Stage) => STAGES.findIndex((s) => s.key === stage);

export const isClosed = (stage: Stage) => stage === "won" || stage === "lost";

export const OPEN_STAGES = STAGES.filter((s) => !isClosed(s.key));
