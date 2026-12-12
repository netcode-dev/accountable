import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import type { Deal } from "../../api/types";
import { totals } from "../../lib/deals";
import { money, shortMoney } from "../../lib/format";
import type { StageInfo } from "../../lib/stages";
import Card from "./Card";

export default function Column({
  stage,
  deals,
  onAdd,
}: {
  stage: StageInfo;
  deals: Deal[];
  onAdd: () => void;
}) {
  const { setNodeRef } = useDroppable({ id: stage.key });
  const { count, value, expected } = totals(deals);

  return (
    <section
      ref={setNodeRef}
      aria-label={`${stage.label} column`}
      className="flex h-[calc(100vh-224px)] min-h-96 min-w-0 flex-col gap-2 rounded-2xl bg-panel p-2.5"
    >
      <header className="flex items-center justify-between">
        <h2
          className="badge px-3 py-[5px] text-[12.5px]"
          style={{ background: stage.color, color: stage.ink }}
        >
          {stage.label}
        </h2>
        <button
          className="btn-quiet flex size-6.5 items-center justify-center rounded-lg"
          aria-label={`Add deal to ${stage.label}`}
          onClick={onAdd}
        >
          <Plus className="size-4" aria-hidden />
        </button>
      </header>
      <div className="px-0.5 pt-0.5 pb-1">
        <p className="num text-[28px] font-bold tracking-[-0.03em]">{shortMoney(value)}</p>
        <p className="hint text-[11.5px]">{count === 1 ? "1 deal" : `${count} deals`}</p>
        <p className="num hint text-[11.5px]">Expected {money(expected)}</p>
      </div>
      <SortableContext items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
          {deals.map((deal) => (
            <Card key={deal.id} deal={deal} />
          ))}
          {count === 0 && <li className="hint py-2 text-center">No deals</li>}
        </ul>
      </SortableContext>
    </section>
  );
}
