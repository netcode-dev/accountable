import { useForm } from "react-hook-form";
import { useOrganizations, useSave } from "../../api/hooks";
import type { Contact, Organization, Status } from "../../api/types";
import { STATUSES } from "../../lib/labels";
import Modal from "../Modal";
import QueryState from "../QueryState";
import { Field, FormShell, nameRules, optionalId, useSubmit } from "./fields";
import SelectInput from "./SelectInput";

interface Props {
  contact?: Contact;
  onClose: () => void;
}

export default function ContactForm({ contact, onClose }: Props) {
  const organizations = useOrganizations();
  return (
    <Modal title={contact ? "Edit contact" : "Add contact"} onClose={onClose}>
      {/* Selects need their options before they can show a value */}
      <QueryState query={organizations}>
        {(data) => <Fields contact={contact} onClose={onClose} organizations={data} />}
      </QueryState>
    </Modal>
  );
}

function Fields({ contact, onClose, organizations }: Props & { organizations: Organization[] }) {
  const save = useSave("contacts", contact?.id);
  const form = useForm({ defaultValues: defaults(contact) });
  const { submit, busy } = useSubmit(
    form,
    (values) =>
      save.mutateAsync({ ...values, organization_id: optionalId(values.organization_id) }),
    onClose,
  );
  const { errors } = form.formState;

  return (
    <FormShell onSubmit={submit} onCancel={onClose} busy={busy} error={errors.root}>
      <Field label="Name" error={errors.name} wide>
        <input className="input" {...form.register("name", nameRules)} />
      </Field>
      <Field label="Email" error={errors.email}>
        <input className="input" type="email" {...form.register("email")} />
      </Field>
      <Field label="Phone" error={errors.phone}>
        <input className="input" {...form.register("phone")} />
      </Field>
      <Field label="Job title" error={errors.job_title}>
        <input className="input" {...form.register("job_title")} />
      </Field>
      <Field label="Status" error={errors.status}>
        <SelectInput
          control={form.control}
          name="status"
          label="Status"
          options={Object.entries(STATUSES)}
        />
      </Field>
      <Field label="Organization" error={errors.organization_id} wide>
        <SelectInput
          control={form.control}
          name="organization_id"
          label="Organization"
          options={[
            ["", "No organization"],
            ...organizations.map((o): [number, string] => [o.id, o.name]),
          ]}
        />
      </Field>
    </FormShell>
  );
}

function defaults(contact?: Contact) {
  return {
    name: contact?.name ?? "",
    email: contact?.email ?? "",
    phone: contact?.phone ?? "",
    job_title: contact?.job_title ?? "",
    organization_id: String(contact?.organization_id ?? ""),
    status: (contact?.status ?? "lead") as Status,
  };
}
