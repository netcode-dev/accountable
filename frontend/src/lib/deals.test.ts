import { expect, test } from "vitest";
import { deal } from "../test/utils";
import { columnDeals, isLate, moveDeal, openDeals, openShares, totals } from "./deals";

const today = "2026-12-10";

test("only an open deal past its expected date is late", () => {
  expect(isLate(deal({ expected_close_date: "2026-12-09" }), today)).toBe(true);
  expect(isLate(deal({ expected_close_date: today }), today)).toBe(false);
  expect(isLate(deal(), today)).toBe(false);
  expect(isLate(deal({ stage: "won", expected_close_date: "2026-01-01" }), today)).toBe(false);
  expect(isLate(deal({ stage: "lost", expected_close_date: "2026-01-01" }), today)).toBe(false);
});

const board = [
  deal({ id: 1, position: 0, value_cents: 10_000, probability: 10 }),
  deal({ id: 2, position: 1, value_cents: 30_000, probability: 33 }),
  deal({ id: 3, stage: "proposal", value_cents: 60_000, probability: 50 }),
  deal({ id: 4, stage: "won", value_cents: 90_000, probability: 100 }),
];

test("totals and shares cover open deals", () => {
  expect(totals(columnDeals(board, "new"))).toEqual({ count: 2, value: 40_000, expected: 10_900 });
  expect(totals(openDeals(board))).toEqual({ count: 3, value: 100_000, expected: 40_900 });
  expect(openShares(board).map((s) => s.percent)).toEqual([40, 0, 60, 0]);
});

test("an empty board has no totals or shares", () => {
  expect(totals([])).toEqual({ count: 0, value: 0, expected: 0 });
  expect(openShares([]).every((s) => s.percent === 0)).toBe(true);
});

test("a move to another column applies the stage rules and renumbers", () => {
  const moved = moveDeal(board, 1, "won", 1, today);
  expect(columnDeals(moved, "won").map((d) => [d.id, d.position])).toEqual([
    [4, 0],
    [1, 1],
  ]);
  expect(columnDeals(moved, "new").map((d) => [d.id, d.position])).toEqual([[2, 0]]);
  expect(moved.find((d) => d.id === 1)).toMatchObject({
    probability: 100,
    actual_close_date: today,
  });
  expect(totals(openDeals(moved)).value).toBe(90_000);
});

test("a reorder keeps the deal's own probability", () => {
  const moved = moveDeal(board, 2, "new", 0, today);
  expect(columnDeals(moved, "new").map((d) => d.id)).toEqual([2, 1]);
  expect(moved.find((d) => d.id === 2)!.probability).toBe(33);
});
