import type { ReactNode } from "react";
import { Panel } from "./ui";

export default function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <Panel title="Details" className="self-start">
      <dl className="flex flex-col gap-3">
        {items.map(([label, value]) => (
          <div key={label}>
            <dt className="hint">{label}</dt>
            <dd className="font-medium break-words whitespace-pre-line">{value || "Not set"}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
