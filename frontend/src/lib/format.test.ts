import { afterEach, expect, test } from "vitest";
import {
  formatDate,
  longDay,
  money,
  monthLabel,
  nowLocal,
  setTeamTimeZone,
  shortMoney,
  todayISO,
} from "./format";

afterEach(() => setTeamTimeZone(undefined));

test("money reads in whole dollars", () => {
  expect(money(1_250_000)).toBe("$12,500");
  expect(money(0)).toBe("$0");
  expect(money(150.5)).toBe("$2");
});

test("large figures have a short form", () => {
  expect(shortMoney(0)).toBe("$0");
  expect(shortMoney(95_000)).toBe("$950");
  expect(shortMoney(650_000)).toBe("$6.5k");
  expect(shortMoney(17_800_000)).toBe("$178k");
  expect(shortMoney(120_000_000)).toBe("$1.2m");
});

test("dates keep their day in any time zone", () => {
  expect(formatDate("2026-12-10")).toBe("10 Dec 2026");
  expect(formatDate("2026-01-01T00:00:00")).toBe("1 Jan 2026");
  expect(todayISO(new Date(2026, 0, 1, 0, 5))).toBe("2026-01-01");
  expect(todayISO(new Date(2026, 11, 31, 23, 55))).toBe("2026-12-31");
  expect(monthLabel("2026-03")).toBe("Mar");
});

test("today and now are the team's, across midnight", () => {
  // 23:30 in London, already tomorrow in Auckland
  const moment = new Date("2026-12-14T23:30:00Z");
  setTeamTimeZone("Europe/London");
  expect(nowLocal(moment)).toBe("2026-12-14T23:30");
  setTeamTimeZone("Pacific/Auckland");
  expect(todayISO(moment)).toBe("2026-12-15");
  expect(nowLocal(moment)).toBe("2026-12-15T12:30");
  expect(longDay(moment)).toBe("Tuesday, 15 December");
});

test("the team's clocks follow a clock change", () => {
  setTeamTimeZone("Europe/London");
  // The clocks go forward at 01:00 UTC
  expect(nowLocal(new Date("2026-03-29T00:59:00Z"))).toBe("2026-03-29T00:59");
  expect(nowLocal(new Date("2026-03-29T01:00:00Z"))).toBe("2026-03-29T02:00");
  expect(todayISO(new Date("2026-03-29T23:30:00Z"))).toBe("2026-03-30");
});
