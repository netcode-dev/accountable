import {
  closestCenter,
  closestCorners,
  pointerWithin,
  type CollisionDetection,
} from "@dnd-kit/core";
import { STAGES } from "../../lib/stages";

const isColumn = (id: unknown) => STAGES.some((s) => s.key === id);

// The card under the pointer wins; a gap picks the nearest card; below the last card means the end
export const boardCollision: CollisionDetection = (args) => {
  // Keyboard dragging has no pointer to test
  if (!args.pointerCoordinates) return closestCorners(args);

  const within = pointerWithin(args);
  const card = within.find((c) => !isColumn(c.id));
  if (card) return [card];
  const column = within.find((c) => isColumn(c.id));
  if (!column) return [];

  // Cards that sit within the column's width
  const frame = args.droppableRects.get(column.id)!;
  const cards = args.droppableContainers.filter((c) => {
    const rect = args.droppableRects.get(c.id);
    return !isColumn(c.id) && rect && rect.left >= frame.left && rect.right <= frame.right;
  });
  const bottom = Math.max(...cards.map((c) => args.droppableRects.get(c.id)!.bottom));
  if (!cards.length || args.pointerCoordinates.y > bottom) return [column];
  return closestCenter({ ...args, droppableContainers: cards });
};
