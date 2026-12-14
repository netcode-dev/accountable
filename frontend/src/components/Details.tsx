import type { ReactNode } from "react";
import { SAMPLE_DATA } from "./AddedBy";
import { Panel } from "./ui";

export default function Details({
  items,
  addedBy,
}: {
  items: [string, ReactNode][];
  addedBy: string | null;
}) {
  return (
    <Panel title="Details" className="self-start">
      <dl className="flex flex-col gap-3">
        {items.map(([label, value]) => (
          <div key={label}>
            <dt className="hint">{label}</dt>
            <dd className="font-medium break-words whitespace-pre-line">{value || "Not set"}</dd>
          </div>
        ))}
        <div>
          <dt className="hint">Added by</dt>
          <dd className="hint">{addedBy ?? SAMPLE_DATA}</dd>
        </div>
      </dl>
    </Panel>
  );
}
