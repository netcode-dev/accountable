import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, useSensor, useSensors,
  type DragEndEvent, type DragOverEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useState } from "react";
import type { Deal, Stage } from "../../api/types";
import { columnDeals, moveDeal, openDeals, openShares, totals } from "../../lib/deals";
import { money } from "../../lib/format";
import { STAGES } from "../../lib/stages";
import { CardBody } from "./Card";
import Column from "./Column";
import { boardCollision } from "./collision";

// Where a card would land: the stage under it, and its place in that column
function dropTarget(deals: Deal[], { active, over }: DragOverEvent | DragEndEvent) {
  if (!over) return;
  const column = STAGES.find((s) => s.key === over.id);
  if (column) {
    return { stage: column.key, position: columnDeals(deals, column.key).filter((d) => d.id !== active.id).length };
  }
  const card = deals.find((d) => d.id === over.id);
  if (!card) return;
  const cards = columnDeals(deals, card.stage);
  let position = cards.findIndex((d) => d.id === card.id);
  // Entering another column below a card's middle places it after that card
  const moving = active.rect.current.translated;
  if (!cards.some((d) => d.id === active.id) && moving && moving.top > over.rect.top + over.rect.height / 2) {
    position += 1;
  }
  return { stage: card.stage, position };
}

export default function Board({ deals, onMove, onAdd }: {
  deals: Deal[];
  onMove: (id: number, stage: Stage, position: number) => void;
  onAdd: (stage?: Stage) => void;
}) {
  const [activeId, setActiveId] = useState<number>();
  // The board as it looks mid-drag, once a card has crossed into another column
  const [draft, setDraft] = useState<Deal[]>();
  const shown = draft ?? deals;
  const active = shown.find((d) => d.id === activeId);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const reset = () => {
    setActiveId(undefined);
    setDraft(undefined);
  };

  const onDragOver = (event: DragOverEvent) => {
    const target = dropTarget(shown, event);
    const current = shown.find((d) => d.id === event.active.id);
    if (target && current && target.stage !== current.stage) {
      setDraft(moveDeal(deals, current.id, target.stage, target.position));
    }
  };

  const onDragEnd = (event: DragEndEvent) => {
    const id = Number(event.active.id);
    const dragged = shown.find((d) => d.id === id);
    const before = deals.find((d) => d.id === id);
    // Over itself, the card stays where the draft already has it
    const target = event.over?.id === id ? dragged : dropTarget(shown, event);
    reset();
    if (!target || !before) return;
    if (target.stage !== before.stage || target.position !== before.position) onMove(id, target.stage, target.position);
  };

  const open = totals(openDeals(shown));
  const shares = openShares(shown);

  return (
    <>
      <header className="mb-5 flex items-end justify-between gap-5">
        <div>
          <h1>Pipeline</h1>
          <p className="text-slate font-serif text-[19px] italic">Every open deal, stage by stage.</p>
        </div>
        <div className="bg-midnight text-mist flex items-center gap-7 rounded-2xl py-3 pr-3.5 pl-5">
          <div>
            <span className="block text-xs">Open value</span>
            <strong className="num text-[22px] text-white" data-testid="open-value">{money(open.value)}</strong>
          </div>
          <div>
            <span className="block text-xs">Expected revenue</span>
            <strong className="num text-[22px] text-white" data-testid="expected-revenue">{money(open.expected)}</strong>
          </div>
          <button className="btn btn-primary" onClick={() => onAdd()}>Add deal</button>
        </div>
      </header>

      <section className="panel mb-3 px-4.5! py-3!" aria-label="Open value by stage">
        <div className="flex items-center justify-between gap-3">
          <h2>Open value by stage</h2>
          <ul className="flex flex-wrap gap-4.5 text-xs">
            {shares.map(({ stage, percent }) => (
              <li key={stage.key} className="flex items-center gap-1">
                <i className="size-2.5 rounded-full" style={{ background: stage.color }} />
                {stage.label} <b className="num">{percent}%</b>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-page mt-[9px] flex h-3.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          {shares.map(({ stage, value }) => value > 0 && <i key={stage.key} style={{ flex: value, background: stage.color }} />)}
        </div>
      </section>

      <DndContext
        sensors={sensors}
        collisionDetection={boardCollision}
        onDragStart={(e) => setActiveId(Number(e.active.id))}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={reset}
      >
        <div className="grid grid-cols-[repeat(6,minmax(172px,1fr))] gap-3 overflow-x-auto pb-1">
          {STAGES.map((stage) => (
            <Column key={stage.key} stage={stage} deals={columnDeals(shown, stage.key)} onAdd={() => onAdd(stage.key)} />
          ))}
        </div>
        {/* The floating copy never blocks the next grab, even while it settles */}
        <DragOverlay className="pointer-events-none">{active && <CardBody deal={active} />}</DragOverlay>
      </DndContext>
    </>
  );
}
