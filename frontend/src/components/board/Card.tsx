import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { memo } from "react";
import { useNavigate } from "react-router";
import type { Deal } from "../../api/types";
import { closeDate, isLate } from "../../lib/deals";
import { formatDate, money } from "../../lib/format";
import { LateBadge } from "../ui";

// Memoised, as every card re-renders on each pointer move
export const CardBody = memo(function CardBody({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const late = isLate(deal);
  const date = closeDate(deal);
  return (
    <div className={`rounded-[11px] p-[11px] ${late ? "bg-late" : "bg-page"}`}>
      {/* A button, so that finishing a drag never follows a link */}
      <button
        className="block text-left text-[13px] font-semibold hover:underline"
        onClick={() => navigate(`/deals/${deal.id}`)}
      >
        {deal.name}
      </button>
      <p className="hint mb-2 min-h-[1lh] text-xs">{deal.organization_name}</p>
      <div className="flex items-center justify-between gap-1.5">
        <span className="num text-[13.5px] font-semibold">{money(deal.value_cents)}</span>
        {late ? <LateBadge /> : <span className="num hint text-[11.5px]">{deal.probability}%</span>}
      </div>
      <p className="num hint text-[11.5px]">
        {date ? formatDate(date) : "No close date"}
        {late && ` · ${deal.probability}%`}
      </p>
    </div>
  );
});

export default function Card({ deal }: { deal: Deal }) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: deal.id,
    // It stays a list item, which holds its own button
    attributes: { role: "listitem" },
  });
  return (
    <li
      // Keys pressed on the button inside open the deal rather than drag it
      ref={(node) => {
        setNodeRef(node);
        setActivatorNodeRef(node);
      }}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex-none cursor-grab touch-none rounded-xl ${isDragging ? "opacity-40" : ""}`}
      aria-label={deal.name}
      data-testid={`card-${deal.id}`}
      {...attributes}
      {...listeners}
    >
      <CardBody deal={deal} />
    </li>
  );
}
