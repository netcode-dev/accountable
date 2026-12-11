import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import { Link } from "react-router";
import { useOrganizations } from "../api/hooks";
import type { Organization } from "../api/types";
import DataTable from "../components/DataTable";
import DeleteRecord from "../components/DeleteRecord";
import OrganizationForm from "../components/forms/OrganizationForm";
import QueryState from "../components/QueryState";
import { PageHeader } from "../components/ui";

const column = createColumnHelper<Organization>();
const columns = [
  column.accessor("name", {
    header: "Name",
    sortingFn: "text",
    cell: (c) => (
      <Link className="link" to={`/organizations/${c.row.original.id}`}>
        {c.getValue()}
      </Link>
    ),
  }),
  column.accessor("industry", { header: "Industry", sortingFn: "text" }),
  column.accessor("website", { header: "Website", sortingFn: "text" }),
];

export default function Organizations() {
  const query = useOrganizations();
  const [form, setForm] = useState<{ record?: Organization }>();
  const [deleting, setDeleting] = useState<Organization>();

  return (
    <>
      <PageHeader title="Organizations">
        <button className="btn btn-primary" onClick={() => setForm({})}>
          Add organization
        </button>
      </PageHeader>
      <QueryState query={query}>
        {(data) => (
          <DataTable
            data={data}
            columns={columns}
            label="organizations"
            rowName={(o) => o.name}
            emptyText="No organizations yet"
            onEdit={(record) => setForm({ record })}
            onDelete={setDeleting}
          />
        )}
      </QueryState>
      {form && <OrganizationForm organization={form.record} onClose={() => setForm(undefined)} />}
      {deleting && (
        <DeleteRecord
          resource="organizations"
          record={deleting}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  );
}
