import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import { Link } from "react-router";
import { useContacts } from "../api/hooks";
import type { Contact, Status } from "../api/types";
import DataTable from "../components/DataTable";
import DeleteRecord from "../components/DeleteRecord";
import ContactForm from "../components/forms/ContactForm";
import QueryState from "../components/QueryState";
import { PageHeader, StatusBadge } from "../components/ui";
import { STATUSES } from "../lib/labels";

const column = createColumnHelper<Contact>();
const columns = [
  column.accessor("name", {
    header: "Name",
    sortingFn: "text",
    cell: (c) => (
      <Link className="link" to={`/contacts/${c.row.original.id}`}>
        {c.getValue()}
      </Link>
    ),
  }),
  column.accessor((c) => c.organization_name ?? "", {
    id: "organization",
    header: "Organization",
    sortingFn: "text",
  }),
  column.accessor("job_title", { header: "Job title", sortingFn: "text" }),
  column.accessor("email", { header: "Email", sortingFn: "text" }),
  column.accessor("phone", { header: "Phone" }),
  column.accessor((c) => STATUSES[c.status], {
    id: "status",
    header: "Status",
    cell: (c) => <StatusBadge status={c.row.original.status} />,
  }),
];

const FILTERS: [Status | "all", string][] = [
  ["all", "All"],
  ...(Object.entries(STATUSES) as [Status, string][]),
];

export default function Contacts() {
  const query = useContacts();
  const [status, setStatus] = useState<Status | "all">("all");
  const [form, setForm] = useState<{ record?: Contact }>();
  const [deleting, setDeleting] = useState<Contact>();

  return (
    <>
      <PageHeader title="Contacts">
        <button className="btn btn-primary" onClick={() => setForm({})}>
          Add contact
        </button>
      </PageHeader>
      <QueryState query={query}>
        {(data) => (
          <DataTable
            data={status === "all" ? data : data.filter((c) => c.status === status)}
            columns={columns}
            label="contacts"
            rowName={(c) => c.name}
            emptyText={
              status === "all"
                ? "No contacts yet"
                : `No contacts with the status ${STATUSES[status]}`
            }
            onEdit={(record) => setForm({ record })}
            onDelete={setDeleting}
            filters={
              <div className="bg-page flex gap-1 rounded-lg p-1" role="group" aria-label="Status">
                {FILTERS.map(([value, label]) => (
                  <button
                    key={value}
                    className={`rounded-md px-3 py-1 font-semibold ${status === value ? "bg-selected text-selected-ink" : ""}`}
                    aria-pressed={status === value}
                    onClick={() => setStatus(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            }
          />
        )}
      </QueryState>
      {form && <ContactForm contact={form.record} onClose={() => setForm(undefined)} />}
      {deleting && (
        <DeleteRecord
          resource="contacts"
          record={deleting}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  );
}
