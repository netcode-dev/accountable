import { useForm } from "react-hook-form";
import { useSave } from "../../api/hooks";
import type { Organization } from "../../api/types";
import Modal from "../Modal";
import { Field, FormShell, nameRules, useSubmit } from "./fields";

export default function OrganizationForm({
  organization,
  onClose,
}: {
  organization?: Organization;
  onClose: () => void;
}) {
  const save = useSave("organizations", organization?.id);
  const form = useForm({ defaultValues: defaults(organization) });
  const { submit, busy } = useSubmit(form, (values) => save.mutateAsync(values), onClose);
  const { errors } = form.formState;

  return (
    <Modal title={organization ? "Edit organization" : "Add organization"} onClose={onClose}>
      <FormShell onSubmit={submit} onCancel={onClose} busy={busy} error={errors.root}>
        <Field label="Name" error={errors.name} wide>
          <input className="input" {...form.register("name", nameRules)} />
        </Field>
        <Field label="Website" error={errors.website}>
          <input className="input" {...form.register("website")} />
        </Field>
        <Field label="Industry" error={errors.industry}>
          <input className="input" {...form.register("industry")} />
        </Field>
        <Field label="Notes" error={errors.notes} wide>
          <textarea className="input" rows={3} {...form.register("notes")} />
        </Field>
      </FormShell>
    </Modal>
  );
}

function defaults(organization?: Organization) {
  return {
    name: organization?.name ?? "",
    website: organization?.website ?? "",
    industry: organization?.industry ?? "",
    notes: organization?.notes ?? "",
  };
}
