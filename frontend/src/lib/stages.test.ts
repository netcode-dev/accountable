import { expect, test } from "vitest";
import { STAGES } from "./stages";

test("stages run in pipeline order with their usual probabilities", () => {
  expect(STAGES.map((s) => [s.label, s.probability])).toEqual([
    ["New", 10],
    ["Qualified", 25],
    ["Proposal", 50],
    ["Negotiation", 75],
    ["Won", 100],
    ["Lost", 0],
  ]);
});
