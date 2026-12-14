import { Link, useParams } from "react-router";
import { useOrganization } from "../api/hooks";
import DealList from "../components/DealList";
import Details from "../components/Details";
import QueryState from "../components/QueryState";
import { Empty, PageHeader, Panel, StatusBadge } from "../components/ui";

export default function Organization() {
  const query = useOrganization(useParams().id!);

  return (
    <QueryState query={query}>
      {(organization) => (
        <>
          <PageHeader title={organization.name} />
          <div className="grid grid-cols-[18rem_minmax(0,1fr)] gap-4">
            <Details
              addedBy={organization.added_by}
              items={[
                ["Website", organization.website],
                ["Industry", organization.industry],
                ["Notes", organization.notes],
              ]}
            />
            <div className="flex flex-col gap-4">
              <Panel title="Contacts">
                <ul>
                  {organization.contacts.map((contact) => (
                    <li key={contact.id} className="flex items-center gap-3 py-2">
                      <Link className="link" to={`/contacts/${contact.id}`}>
                        {contact.name}
                      </Link>
                      <span className="hint flex-1">{contact.job_title}</span>
                      <StatusBadge status={contact.status} />
                    </li>
                  ))}
                </ul>
                {organization.contacts.length === 0 && <Empty>No contacts yet</Empty>}
              </Panel>
              <DealList deals={organization.deals} />
            </div>
          </div>
        </>
      )}
    </QueryState>
  );
}
