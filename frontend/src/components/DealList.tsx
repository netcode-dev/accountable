import { Link } from "react-router";
import type { Deal } from "../api/types";
import { closeDate, isLate } from "../lib/deals";
import { formatDate, money } from "../lib/format";
import { Empty, LateBadge, Panel, StageBadge } from "./ui";

export default function DealList({ deals }: { deals: Deal[] }) {
  return (
    <Panel title="Deals">
      <ul>
        {deals.map((deal) => {
          const date = closeDate(deal);
          return (
            <li key={deal.id} className="flex items-center gap-3 py-2">
              <Link className="link min-w-0 flex-1" to={`/deals/${deal.id}`}>
                {deal.name}
              </Link>
              {isLate(deal) && <LateBadge />}
              <StageBadge stage={deal.stage} />
              <span className="num hint w-24 text-right">{date && formatDate(date)}</span>
              <span className="num w-24 text-right font-semibold">{money(deal.value_cents)}</span>
            </li>
          );
        })}
      </ul>
      {deals.length === 0 && <Empty>No deals yet</Empty>}
    </Panel>
  );
}
