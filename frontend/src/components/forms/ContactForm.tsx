import { useForm } from "react-hook-form";
import { useOrganizations, useSave } from "../../api/hooks";
import type { Contact, Organization, Status } from "../../api/types";
import { STATUSES } from "../../lib/labels";
import Modal from "../Modal";
import { Field, FormShell, nameRules, optionalId, useSubmit } from "./fields";

interface Props {
  contact?: Contact;
  onClose: () => void;
}

export default function ContactForm({ contact, onClose }: Props) {
  const organizations = useOrganizations();
  return (
    <Modal title={contact ? "Edit contact" : "Add contact"} onClose={onClose}>
      {/* Selects need their options before they can show a value */}
      {organizations.data && <Fields contact={contact} onClose={onClose} organizations={organizations.data} />}
    </Modal>
  );
}

function Fields({ contact, onClose, organizations }: Props & { organizations: Organization[] }) {
  const save = useSave("contacts", contact?.id);
  const form = useForm({
    defaultValues: {
      name: contact?.name ?? "",
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      job_title: contact?.job_title ?? "",
      organization_id: String(contact?.organization_id ?? ""),
      status: (contact?.status ?? "lead") as Status,
    },
  });
  const { submit, busy } = useSubmit(
    form,
    (values) => save.mutateAsync({ ...values, organization_id: optionalId(values.organization_id) }),
    onClose,
  );
  const { errors } = form.formState;

  return (
    <FormShell onSubmit={submit} onCancel={onClose} busy={busy} error={errors.root?.message}>
      <Field label="Name" error={errors.name?.message} wide>
        <input className="input" {...form.register("name", nameRules)} />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <input className="input" type="email" {...form.register("email")} />
      </Field>
      <Field label="Phone" error={errors.phone?.message}>
        <input className="input" {...form.register("phone")} />
      </Field>
      <Field label="Job title" error={errors.job_title?.message}>
        <input className="input" {...form.register("job_title")} />
      </Field>
      <Field label="Status" error={errors.status?.message}>
        <select className="input" {...form.register("status")}>
          {Object.entries(STATUSES).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </Field>
      <Field label="Organization" error={errors.organization_id?.message} wide>
        <select className="input" {...form.register("organization_id")}>
          <option value="">No organization</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
      </Field>
    </FormShell>
  );
}
