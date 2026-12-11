import type { DragEndEvent, DragOverEvent } from "@dnd-kit/core";
import type { Deal } from "../../api/types";
import { columnDeals } from "../../lib/deals";
import { STAGES } from "../../lib/stages";

// Where a card would land: the stage under it, and its place in that column
export function dropTarget(deals: Deal[], { active, over }: DragOverEvent | DragEndEvent) {
  if (!over) return;
  const column = STAGES.find((s) => s.key === over.id);
  if (column) {
    return {
      stage: column.key,
      position: columnDeals(deals, column.key).filter((d) => d.id !== active.id).length,
    };
  }
  const card = deals.find((d) => d.id === over.id);
  if (!card) return;
  const cards = columnDeals(deals, card.stage);
  let position = cards.findIndex((d) => d.id === card.id);
  // Entering another column below a card's middle places it after that card
  const moving = active.rect.current.translated;
  if (
    !cards.some((d) => d.id === active.id) &&
    moving &&
    moving.top > over.rect.top + over.rect.height / 2
  ) {
    position += 1;
  }
  return { stage: card.stage, position };
}
