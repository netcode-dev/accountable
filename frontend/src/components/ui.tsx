import type { ReactNode } from "react";
import type { ActivityType, Stage, Status } from "../api/types";
import { ACTIVITY_TYPES, STATUSES } from "../lib/labels";
import { stageInfo } from "../lib/stages";

export function PageHeader({
  title,
  tagline,
  children,
}: {
  title: ReactNode;
  tagline?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-5 flex items-end justify-between gap-5">
      <div className="min-w-0">
        <h1>{title}</h1>
        {tagline && <p className="text-slate font-serif text-[19px] italic">{tagline}</p>}
      </div>
      {children}
    </header>
  );
}

export function Panel({
  title,
  hint,
  children,
  className = "",
}: {
  title: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`} aria-label={title}>
      <header className="mb-3.5 flex items-center justify-between gap-3">
        <h2>{title}</h2>
        {hint && <span className="hint">{hint}</span>}
      </header>
      {children}
    </section>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="hint py-3">{children}</p>
);

export function StageBadge({ stage }: { stage: Stage }) {
  const { label, color, ink } = stageInfo(stage);
  return (
    <span className="badge" style={{ background: color, color: ink }}>
      {label}
    </span>
  );
}

export const LateBadge = ({ label = "Late" }: { label?: string }) => (
  <span className="badge bg-raspberry text-white">{label}</span>
);

const STATUS_STYLES: Record<Status, string> = {
  lead: "bg-[#fff0cf] text-amber-ink",
  qualified: "bg-[#dceff5] text-midnight",
  customer: "bg-[#d3f8ee] text-sea-ink",
};

export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`badge ${STATUS_STYLES[status]}`}>{STATUSES[status]}</span>
);

const KIND_STYLES: Record<ActivityType, string> = {
  stage_change: "bg-midnight text-white",
  call: "bg-[#d3f8ee]",
  email: "bg-[#dceff5]",
  note: "bg-[#fff0cf]",
};

export const KindBadge = ({ type }: { type: ActivityType }) => (
  <span className={`badge w-23 shrink-0 text-center ${KIND_STYLES[type]}`}>
    {ACTIVITY_TYPES[type]}
  </span>
);
