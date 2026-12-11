import { useForm } from "react-hook-form";
import { useContacts, useOrganizations, useSave } from "../../api/hooks";
import type { Contact, Deal, Organization, Stage } from "../../api/types";
import { todayISO } from "../../lib/format";
import { isClosed, stageInfo, STAGES } from "../../lib/stages";
import Modal from "../Modal";
import { Field, FormShell, nameRules, optionalId, useSubmit } from "./fields";

interface Props {
  deal?: Deal;
  stage?: Stage;
  onClose: () => void;
}

export default function DealForm(props: Props) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  return (
    <Modal title={props.deal ? "Edit deal" : "Add deal"} onClose={props.onClose}>
      {organizations.data && contacts.data && (
        <Fields {...props} organizations={organizations.data} contacts={contacts.data} />
      )}
    </Modal>
  );
}

function Fields({ deal, stage: startStage = "new", onClose, organizations, contacts }: Props & {
  organizations: Organization[];
  contacts: Contact[];
}) {
  const save = useSave("deals", deal?.id);
  const initialStage = deal?.stage ?? startStage;
  const form = useForm({
    defaultValues: {
      name: deal?.name ?? "",
      organization_id: String(deal?.organization_id ?? ""),
      contact_id: String(deal?.contact_id ?? ""),
      stage: initialStage,
      value: String((deal?.value_cents ?? 0) / 100),
      probability: String(deal?.probability ?? stageInfo(initialStage).probability),
      expected_close_date: deal?.expected_close_date ?? "",
      actual_close_date: deal?.actual_close_date ?? (isClosed(initialStage) ? todayISO() : ""),
    },
  });
  const { submit, busy } = useSubmit(
    form,
    ({ value, ...values }) =>
      save.mutateAsync({
        ...values,
        organization_id: optionalId(values.organization_id),
        contact_id: optionalId(values.contact_id),
        value_cents: Math.round(Number(value) * 100),
        probability: Number(values.probability),
        expected_close_date: values.expected_close_date || null,
        actual_close_date: isClosed(values.stage) ? values.actual_close_date || null : null,
      }),
    onClose,
  );
  const { errors } = form.formState;
  const closed = isClosed(form.watch("stage"));

  // A new stage brings its usual probability; going back restores the deal's own
  const onStageChange = (next: Stage) => {
    const restored = deal && deal.stage === next;
    form.setValue("probability", String(restored ? deal.probability : stageInfo(next).probability));
    form.setValue("actual_close_date", restored ? (deal.actual_close_date ?? "") : isClosed(next) ? todayISO() : "");
  };

  return (
    <FormShell onSubmit={submit} onCancel={onClose} busy={busy} error={errors.root?.message}>
      <Field label="Name" error={errors.name?.message} wide>
        <input className="input" {...form.register("name", nameRules)} />
      </Field>
      <Field label="Organization" error={errors.organization_id?.message}>
        <select className="input" {...form.register("organization_id")}>
          <option value="">No organization</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
      </Field>
      <Field label="Main contact" error={errors.contact_id?.message}>
        <select className="input" {...form.register("contact_id")}>
          <option value="">No main contact</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.organization_name ? `${c.name} (${c.organization_name})` : c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Stage" error={errors.stage?.message}>
        <select className="input" {...form.register("stage", { onChange: (e) => onStageChange(e.target.value) })}>
          {STAGES.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
      </Field>
      <Field label="Value (US$)" error={errors.value?.message}>
        <input
          className="input num"
          type="number"
          step="any"
          min="0"
          {...form.register("value", {
            validate: (v) => (v !== "" && Number(v) >= 0) || "Enter an amount of zero or more",
          })}
        />
      </Field>
      <Field label="Probability (%)" error={errors.probability?.message}>
        <input
          className="input num"
          type="number"
          min="0"
          max="100"
          {...form.register("probability", {
            validate: (v) =>
              (v !== "" && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100) ||
              "Enter a whole number from 0 to 100",
          })}
        />
      </Field>
      <Field label="Expected close date" error={errors.expected_close_date?.message}>
        <input className="input" type="date" {...form.register("expected_close_date")} />
      </Field>
      {closed && (
        <Field label="Actual close date" error={errors.actual_close_date?.message}>
          <input className="input" type="date" {...form.register("actual_close_date")} />
        </Field>
      )}
    </FormShell>
  );
}
