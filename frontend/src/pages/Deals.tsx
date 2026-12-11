import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import { Link } from "react-router";
import { useDeals } from "../api/hooks";
import type { Deal } from "../api/types";
import DataTable from "../components/DataTable";
import DeleteRecord from "../components/DeleteRecord";
import DealForm from "../components/forms/DealForm";
import QueryState from "../components/QueryState";
import { LateBadge, PageHeader, StageBadge } from "../components/ui";
import { closeDate, isLate } from "../lib/deals";
import { formatDate, money } from "../lib/format";
import { stageInfo, stageOrder } from "../lib/stages";

const column = createColumnHelper<Deal>();
const columns = [
  column.accessor("name", {
    header: "Name",
    sortingFn: "text",
    cell: (c) => (
      <Link className="link" to={`/deals/${c.row.original.id}`}>
        {c.getValue()}
      </Link>
    ),
  }),
  column.accessor((d) => d.organization_name ?? "", {
    id: "organization",
    header: "Organization",
    sortingFn: "text",
  }),
  column.accessor((d) => stageInfo(d.stage).label, {
    id: "stage",
    header: "Stage",
    // Pipeline order, not alphabetical
    sortingFn: (a, b) => stageOrder(a.original.stage) - stageOrder(b.original.stage),
    cell: (c) => <StageBadge stage={c.row.original.stage} />,
  }),
  column.accessor("value_cents", {
    header: "Value",
    enableGlobalFilter: false,
    sortingFn: "basic",
    cell: (c) => <span className="num">{money(c.getValue())}</span>,
  }),
  column.accessor("probability", {
    header: "Probability",
    enableGlobalFilter: false,
    sortingFn: "basic",
    cell: (c) => <span className="num">{c.getValue()}%</span>,
  }),
  column.accessor((d) => closeDate(d) ?? "", {
    id: "close_date",
    header: "Close date",
    enableGlobalFilter: false,
    sortingFn: "alphanumeric",
    cell: (c) => (
      <span className="flex items-center gap-2">
        <span className="num">{c.getValue() && formatDate(c.getValue())}</span>
        {isLate(c.row.original) && <LateBadge />}
      </span>
    ),
  }),
];

export default function Deals() {
  const query = useDeals();
  const [form, setForm] = useState<{ record?: Deal }>();
  const [deleting, setDeleting] = useState<Deal>();

  return (
    <>
      <PageHeader title="Deals">
        <button className="btn btn-primary" onClick={() => setForm({})}>
          Add deal
        </button>
      </PageHeader>
      <QueryState query={query}>
        {(data) => (
          <DataTable
            // The list arrives in board order, so the table starts newest first
            data={[...data].sort((a, b) => b.id - a.id)}
            columns={columns}
            label="deals"
            rowName={(d) => d.name}
            emptyText="No deals yet"
            onEdit={(record) => setForm({ record })}
            onDelete={setDeleting}
          />
        )}
      </QueryState>
      {form && <DealForm deal={form.record} onClose={() => setForm(undefined)} />}
      {deleting && (
        <DeleteRecord resource="deals" record={deleting} onClose={() => setDeleting(undefined)} />
      )}
    </>
  );
}
