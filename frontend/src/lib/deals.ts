import type { Deal, Stage } from "../api/types";
import { todayISO } from "./format";
import { isClosed, OPEN_STAGES, stageInfo } from "./stages";

export const isLate = (deal: Deal, today = todayISO()) =>
  !isClosed(deal.stage) && !!deal.expected_close_date && deal.expected_close_date < today;

export const closeDate = (deal: Deal) =>
  isClosed(deal.stage) ? deal.actual_close_date : deal.expected_close_date;

export function totals(deals: Deal[]) {
  return {
    count: deals.length,
    value: deals.reduce((sum, d) => sum + d.value_cents, 0),
    // Summed before dividing, so rounding happens only on display
    expected: deals.reduce((sum, d) => sum + d.value_cents * d.probability, 0) / 100,
  };
}

export const openDeals = (deals: Deal[]) => deals.filter((d) => !isClosed(d.stage));

export const columnDeals = (deals: Deal[], stage: Stage) =>
  deals.filter((d) => d.stage === stage).sort((a, b) => a.position - b.position || a.id - b.id);

// Each open stage's share of open value, as a whole percentage
export function openShares(deals: Deal[]) {
  const total = totals(openDeals(deals)).value;
  return OPEN_STAGES.map((stage) => {
    const value = totals(columnDeals(deals, stage.key)).value;
    return { stage, value, percent: total ? Math.round((value / total) * 100) : 0 };
  });
}

// The deals as the server will hold them after a card moves
export function moveDeal(
  deals: Deal[],
  id: number,
  stage: Stage,
  position: number,
  today = todayISO(),
): Deal[] {
  const current = deals.find((d) => d.id === id);
  if (!current) return deals;
  const changed = current.stage !== stage;
  const moved: Deal = changed
    ? {
        ...current,
        stage,
        probability: stageInfo(stage).probability,
        actual_close_date: isClosed(stage) ? today : null,
      }
    : current;

  const target = columnDeals(deals, stage).filter((d) => d.id !== id);
  target.splice(position, 0, moved);
  const source = changed ? columnDeals(deals, current.stage).filter((d) => d.id !== id) : [];

  const updates = new Map<number, Deal>();
  for (const column of [target, source]) {
    column.forEach((deal, index) => updates.set(deal.id, { ...deal, position: index }));
  }
  return deals.map((d) => updates.get(d.id) ?? d);
}
