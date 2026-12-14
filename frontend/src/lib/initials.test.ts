import { expect, test } from "vitest";
import { initials } from "./initials";

test.each([
  ["Cher", "C"],
  ["Test Person", "TP"],
  ["  ana maria  lópez ", "AL"],
  ["émile zola", "ÉZ"],
  ["test@example.com", "T"],
  ["", ""],
])("%j gives %j", (name, expected) => {
  expect(initials(name)).toBe(expected);
});
