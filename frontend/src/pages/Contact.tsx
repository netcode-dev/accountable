import { Link, useParams } from "react-router";
import { useContact } from "../api/hooks";
import DealList from "../components/DealList";
import Details from "../components/Details";
import QueryState from "../components/QueryState";
import Timeline from "../components/Timeline";
import { PageHeader, StatusBadge } from "../components/ui";

export default function Contact() {
  const query = useContact(useParams().id!);

  return (
    <QueryState query={query}>
      {(contact) => (
        <>
          <PageHeader title={contact.name} />
          <div className="grid grid-cols-[18rem_minmax(0,1fr)] gap-4">
            <Details
              addedBy={contact.added_by}
              items={[
                ["Status", <StatusBadge status={contact.status} />],
                [
                  "Organization",
                  contact.organization_id && (
                    <Link className="link" to={`/organizations/${contact.organization_id}`}>
                      {contact.organization_name}
                    </Link>
                  ),
                ],
                ["Job title", contact.job_title],
                ["Email", contact.email],
                ["Phone", contact.phone],
              ]}
            />
            <div className="flex flex-col gap-4">
              <DealList deals={contact.deals} />
              <Timeline
                activities={contact.activities}
                parent={{ contact_id: contact.id }}
                showDeal
              />
            </div>
          </div>
        </>
      )}
    </QueryState>
  );
}
