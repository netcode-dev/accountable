import type { ClientRect, CollisionDetection, DragEndEvent, UniqueIdentifier } from "@dnd-kit/core";
import { describe, expect, test } from "vitest";
import { deal } from "../../test/utils";
import { boardCollision } from "./collision";
import { dropTarget } from "./dropTarget";

const rect = (left: number, top: number, width: number, height: number): ClientRect => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
});

const deals = [
  deal({ id: 1, stage: "new", position: 0 }),
  deal({ id: 2, stage: "new", position: 1 }),
  deal({ id: 3, stage: "won", position: 0 }),
];

const drag = (activeId: number, overId: UniqueIdentifier | null, movingTop = 0) =>
  ({
    active: { id: activeId, rect: { current: { translated: rect(0, movingTop, 100, 40) } } },
    over: overId === null ? null : { id: overId, rect: rect(0, 100, 100, 40) },
  }) as unknown as DragEndEvent;

describe("drop target", () => {
  test("nothing under the card means no move", () => {
    expect(dropTarget(deals, drag(1, null))).toBeUndefined();
  });

  test("a column takes the card at its end", () => {
    expect(dropTarget(deals, drag(1, "won"))).toEqual({ stage: "won", position: 1 });
    expect(dropTarget(deals, drag(1, "new"))).toEqual({ stage: "new", position: 1 });
  });

  test("a card in the same column gives its own place", () => {
    expect(dropTarget(deals, drag(1, 2, 200))).toEqual({ stage: "new", position: 1 });
  });

  test("entering another column below a card's middle lands after it", () => {
    expect(dropTarget(deals, drag(3, 1, 130))).toEqual({ stage: "new", position: 1 });
    expect(dropTarget(deals, drag(3, 1, 90))).toEqual({ stage: "new", position: 0 });
  });

  test("an unknown card means no move", () => {
    expect(dropTarget(deals, drag(1, 99))).toBeUndefined();
  });
});

describe("board collision", () => {
  const rects = new Map<UniqueIdentifier, ClientRect>([
    ["new", rect(0, 0, 100, 500)],
    [1, rect(5, 50, 90, 50)],
    [2, rect(5, 120, 90, 50)],
    ["won", rect(200, 0, 100, 500)],
  ]);
  const containers = [...rects.keys()].map((id) => ({ id, data: { current: undefined } }));

  const collide = (pointer: { x: number; y: number } | null) =>
    boardCollision({
      active: { id: 3 },
      collisionRect: pointer ? rect(pointer.x - 10, pointer.y - 10, 20, 20) : rect(0, 105, 20, 20),
      droppableRects: rects,
      droppableContainers: containers,
      pointerCoordinates: pointer,
    } as unknown as Parameters<CollisionDetection>[0]).map((c) => c.id);

  test("the card under the pointer wins", () => {
    expect(collide({ x: 50, y: 70 })).toEqual([1]);
  });

  test("a gap between cards picks the nearest card", () => {
    expect(collide({ x: 50, y: 105 })[0]).toBe(1);
    expect(collide({ x: 50, y: 115 })[0]).toBe(2);
  });

  test("below the last card means the end of the column", () => {
    expect(collide({ x: 50, y: 400 })).toEqual(["new"]);
  });

  test("an empty column takes the card", () => {
    expect(collide({ x: 250, y: 50 })).toEqual(["won"]);
  });

  test("outside every column there is no target", () => {
    expect(collide({ x: 150, y: 50 })).toEqual([]);
  });

  test("keyboard dragging uses the nearest corners", () => {
    expect(collide(null).length).toBeGreaterThan(0);
  });
});
