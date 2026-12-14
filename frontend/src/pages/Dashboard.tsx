import { useState } from "react";
import { Link } from "react-router";
import { useDashboard, useSave } from "../api/hooks";
import type { Activity, Dashboard as Figures } from "../api/types";
import AddedBy from "../components/AddedBy";
import { DealsChart, RevenueChart } from "../components/charts/WonCharts";
import DealForm from "../components/forms/DealForm";
import { useNotify } from "../components/Notices";
import QueryState from "../components/QueryState";
import { Empty, KindBadge, LateBadge, PageHeader, Panel } from "../components/ui";
import { isLate } from "../lib/deals";
import { formatDate, longDay, money, todayISO } from "../lib/format";
import { stageInfo } from "../lib/stages";

function Figure({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <section className="panel" aria-label={label}>
      <h2 className="hint font-normal">{label}</h2>
      <p className="num my-1.5 text-[27px] font-bold">{value}</p>
      <p className="hint">{note}</p>
    </section>
  );
}

// Who an activity is with, linked to that record
function Subject({
  activity,
  organization = true,
}: {
  activity: Activity;
  organization?: boolean;
}) {
  const to = activity.deal_id ? `/deals/${activity.deal_id}` : `/contacts/${activity.contact_id}`;
  const name = activity.deal_id ? activity.deal_name : activity.contact_name;
  return (
    <p className="hint text-xs leading-[17.5px]">
      <Link className="hover:underline" to={to}>
        {name}
      </Link>
      {organization && activity.organization_name && ` · ${activity.organization_name}`}
    </p>
  );
}

function Funnel({ funnel }: { funnel: Figures["funnel"] }) {
  const widest = Math.max(1, ...funnel.map((f) => f.value_cents));
  return (
    <ul className="flex flex-col gap-[3px]">
      {funnel.map(({ stage, value_cents }) => (
        <li key={stage} className="grid grid-cols-[82px_1fr_78px] items-center gap-2.5">
          <span>{stageInfo(stage).label}</span>
          <i
            className="mx-auto block h-8.5 rounded-md"
            style={{
              width: `${(value_cents / widest) * 100}%`,
              background: stageInfo(stage).color,
            }}
          />
          <b className="num text-right text-[12.5px]">{money(value_cents)}</b>
        </li>
      ))}
    </ul>
  );
}

function ClosingSoon({ deals }: { deals: Figures["closing_soon"] }) {
  if (!deals.length) return <Empty>No deals closing soon</Empty>;
  return (
    <ul>
      {deals.map((deal) => (
        <li key={deal.id} className="flex items-center gap-2.5 py-1">
          <i
            className="size-2.5 flex-none rounded-full"
            style={{ background: stageInfo(deal.stage).color }}
          />
          <div className="min-w-0 flex-1">
            <Link className="link block text-[13.5px]" to={`/deals/${deal.id}`}>
              {deal.name}
            </Link>
            <p className="hint text-xs leading-[17.5px]">
              {[deal.organization_name, stageInfo(deal.stage).label].filter(Boolean).join(" · ")}
            </p>
          </div>
          {isLate(deal) && <LateBadge />}
          <span className="num hint text-[11.5px] whitespace-nowrap">
            {formatDate(deal.expected_close_date!)}
          </span>
          <span className="num w-18 text-right text-[13px] font-bold">
            {money(deal.value_cents)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function FollowUp({ activity }: { activity: Activity }) {
  const save = useSave("activities", activity.id);
  const notify = useNotify();
  return (
    <li className="flex items-center gap-2.5 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-semibold break-words">{activity.description}</p>
        <Subject activity={activity} />
        <AddedBy name={activity.added_by} />
      </div>
      {activity.follow_up_date! < todayISO() && <LateBadge label="Overdue" />}
      <span className="num hint text-[11.5px] whitespace-nowrap">
        {formatDate(activity.follow_up_date!)}
      </span>
      <button
        className="btn btn-quiet btn-small"
        disabled={save.isPending}
        onClick={() => save.mutate({ done: true }, { onError: (e) => notify(e.message, "error") })}
      >
        Mark done
      </button>
    </li>
  );
}

export function DashboardView({ figures }: { figures: Figures }) {
  const month = figures.months.at(-1)!;
  const lastMonth = figures.months.at(-2)!;
  const followUps = [...figures.follow_ups.overdue, ...figures.follow_ups.upcoming];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-4 gap-4">
        <Figure
          label="Open pipeline"
          value={money(figures.open_value_cents)}
          note={figures.open_deals === 1 ? "1 open deal" : `${figures.open_deals} open deals`}
        />
        <Figure
          label="Expected revenue"
          value={money(figures.expected_revenue_cents)}
          note="Value × probability"
        />
        <Figure
          label="Revenue won this month"
          value={money(month.revenue_cents)}
          note={`${money(lastMonth.revenue_cents)} last month`}
        />
        <Figure
          label="Deals won this month"
          value={String(month.deals)}
          note={`${lastMonth.deals} last month`}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Panel title="Revenue won" hint="Last 12 months">
          <RevenueChart months={figures.months} />
        </Panel>
        <Panel title="Deals won" hint="Last 12 months">
          <DealsChart months={figures.months} />
        </Panel>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Panel title="Sales funnel" hint="Open and won, at stage or beyond">
          <Funnel funnel={figures.funnel} />
        </Panel>
        <Panel title="Closing soon" hint="Open deals by close date">
          <ClosingSoon deals={figures.closing_soon} />
        </Panel>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Panel title="Follow-ups">
          <ul className="max-h-[34rem] overflow-y-auto">
            {followUps.map((a) => (
              <FollowUp key={a.id} activity={a} />
            ))}
          </ul>
          {followUps.length === 0 && <Empty>No follow-ups due</Empty>}
        </Panel>
        <Panel title="Recent activity">
          <ul>
            {figures.recent_activity.map((a) => (
              <li key={a.id} className="flex items-center gap-2.5 py-2">
                <KindBadge type={a.type} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold break-words">{a.description}</p>
                  <Subject activity={a} organization={Boolean(a.deal_id)} />
                  <AddedBy name={a.added_by} />
                </div>
                <span className="num hint text-[11.5px] whitespace-nowrap">
                  {formatDate(a.occurred_at)}
                </span>
              </li>
            ))}
          </ul>
          {figures.recent_activity.length === 0 && <Empty>No activity yet</Empty>}
        </Panel>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const query = useDashboard();
  const [adding, setAdding] = useState(false);

  return (
    <>
      <PageHeader title="Dashboard" tagline={`${longDay()}. Here is how sales are going.`}>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          Add deal
        </button>
      </PageHeader>
      <QueryState query={query}>{(figures) => <DashboardView figures={figures} />}</QueryState>
      {adding && <DealForm onClose={() => setAdding(false)} />}
    </>
  );
}
