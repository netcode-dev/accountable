import type { ContactDetail, DealDetail, OrganizationDetail } from "../api/types";

const count = (n: number, noun: string, plural = `${noun}s`) => `${n} ${n === 1 ? noun : plural}`;

export type DeleteTarget =
  | { resource: "organizations"; record: OrganizationDetail }
  | { resource: "contacts"; record: ContactDetail }
  | { resource: "deals"; record: DealDetail };

// What happens to the linked records, with counts
export function deleteMessage({ resource, record }: DeleteTarget): string {
  if (resource === "organizations") {
    return (
      `${count(record.contacts.length, "contact")} and ${count(record.deals.length, "deal")} ` +
      "will be kept, without an organization."
    );
  }
  const own = record.activities.filter(
    (a) => (resource === "contacts" ? a.contact_id : a.deal_id) === record.id,
  );
  const deleted = `${count(own.length, "activity", "activities")} will be deleted with it.`;
  if (resource === "contacts") {
    return `${count(record.deals.length, "deal")} will be kept, without a main contact. ${deleted}`;
  }
  return deleted;
}
