import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import { useDeal } from "../api/hooks";
import Details from "../components/Details";
import QueryState from "../components/QueryState";
import Timeline from "../components/Timeline";
import { LateBadge, PageHeader, StageBadge } from "../components/ui";
import { isLate } from "../lib/deals";
import { formatDate, money } from "../lib/format";
import { isClosed } from "../lib/stages";

export default function Deal() {
  const query = useDeal(useParams().id!);

  return (
    <QueryState query={query}>
      {(deal) => {
        const closedOn: [string, ReactNode][] = isClosed(deal.stage)
          ? [["Actual close date", deal.actual_close_date && formatDate(deal.actual_close_date)]]
          : [];
        return (
          <>
            <PageHeader title={deal.name}>{isLate(deal) && <LateBadge />}</PageHeader>
            <div className="grid grid-cols-[18rem_minmax(0,1fr)] gap-4">
              <Details
                addedBy={deal.added_by}
                items={[
                  ["Stage", <StageBadge stage={deal.stage} />],
                  ["Value", <span className="num">{money(deal.value_cents)}</span>],
                  ["Probability", <span className="num">{deal.probability}%</span>],
                  [
                    "Expected close date",
                    deal.expected_close_date && formatDate(deal.expected_close_date),
                  ],
                  ...closedOn,
                  [
                    "Organization",
                    deal.organization_id && (
                      <Link className="link" to={`/organizations/${deal.organization_id}`}>
                        {deal.organization_name}
                      </Link>
                    ),
                  ],
                  [
                    "Main contact",
                    deal.contact_id && (
                      <Link className="link" to={`/contacts/${deal.contact_id}`}>
                        {deal.contact_name}
                      </Link>
                    ),
                  ],
                ]}
              />
              <div className="self-start">
                <Timeline activities={deal.activities} parent={{ deal_id: deal.id }} />
              </div>
            </div>
          </>
        );
      }}
    </QueryState>
  );
}
