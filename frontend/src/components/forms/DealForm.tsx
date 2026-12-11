import { useForm, useWatch } from "react-hook-form";
import { useContacts, useOrganizations, useSave } from "../../api/hooks";
import type { Contact, Deal, Organization, Stage } from "../../api/types";
import { todayISO } from "../../lib/format";
import { isClosed, stageInfo, STAGES } from "../../lib/stages";
import Modal from "../Modal";
import QueryState from "../QueryState";
import { Field, FormShell, nameRules, optionalId, useSubmit } from "./fields";
import SelectInput from "./SelectInput";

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
      <QueryState query={organizations}>
        {(organizationList) => (
          <QueryState query={contacts}>
            {(contactList) => (
              <Fields {...props} organizations={organizationList} contacts={contactList} />
            )}
          </QueryState>
        )}
      </QueryState>
    </Modal>
  );
}

function Fields({
  deal,
  stage: startStage = "new",
  onClose,
  organizations,
  contacts,
}: Props & {
  organizations: Organization[];
  contacts: Contact[];
}) {
  const save = useSave("deals", deal?.id);
  const form = useForm({ defaultValues: defaults(deal, startStage) });
  const { submit, busy } = useSubmit(form, (values) => save.mutateAsync(payload(values)), onClose);
  const { errors } = form.formState;
  const closed = isClosed(useWatch({ control: form.control, name: "stage" }));

  const onStageChange = (next: Stage) => {
    const { probability, actual_close_date } = stageChange(deal, next);
    form.setValue("probability", probability);
    form.setValue("actual_close_date", actual_close_date);
  };

  return (
    <FormShell onSubmit={submit} onCancel={onClose} busy={busy} error={errors.root}>
      <Field label="Name" error={errors.name} wide>
        <input className="input" {...form.register("name", nameRules)} />
      </Field>
      <Field label="Organization" error={errors.organization_id}>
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
      <Field label="Main contact" error={errors.contact_id}>
        <SelectInput
          control={form.control}
          name="contact_id"
          label="Main contact"
          options={[
            ["", "No main contact"],
            ...contacts.map((c): [number, string] => [c.id, contactLabel(c)]),
          ]}
        />
      </Field>
      <Field label="Stage" error={errors.stage}>
        <SelectInput
          control={form.control}
          name="stage"
          label="Stage"
          options={STAGES.map((s) => [s.key, s.label])}
          onChange={(next) => onStageChange(next as Stage)}
        />
      </Field>
      <Field label="Value (US$)" error={errors.value}>
        <input
          className="input num"
          type="number"
          step="any"
          min="0"
          {...form.register("value", { validate: validValue })}
        />
      </Field>
      <Field label="Probability (%)" error={errors.probability}>
        <input
          className="input num"
          type="number"
          min="0"
          max="100"
          {...form.register("probability", { validate: validProbability })}
        />
      </Field>
      <Field label="Expected close date" error={errors.expected_close_date}>
        <input className="input" type="date" {...form.register("expected_close_date")} />
      </Field>
      {closed && (
        <Field label="Actual close date" error={errors.actual_close_date}>
          <input
            className="input"
            type="date"
            {...form.register("actual_close_date", {
              validate: (v) => !isClosed(form.getValues("stage")) || !!v || "Enter the close date",
            })}
          />
        </Field>
      )}
    </FormShell>
  );
}

type Values = ReturnType<typeof defaults>;

function defaults(deal: Deal | undefined, startStage: Stage) {
  return deal ? fromDeal(deal) : blank(startStage);
}

function fromDeal(deal: Deal) {
  return {
    name: deal.name,
    organization_id: String(deal.organization_id ?? ""),
    contact_id: String(deal.contact_id ?? ""),
    stage: deal.stage,
    value: String(deal.value_cents / 100),
    probability: String(deal.probability),
    expected_close_date: deal.expected_close_date ?? "",
    actual_close_date: deal.actual_close_date ?? closeDateFor(deal.stage),
  };
}

function blank(stage: Stage) {
  return {
    name: "",
    organization_id: "",
    contact_id: "",
    stage,
    value: "0",
    probability: String(stageInfo(stage).probability),
    expected_close_date: "",
    actual_close_date: closeDateFor(stage),
  };
}

const closeDateFor = (stage: Stage) => (isClosed(stage) ? todayISO() : "");

function payload({ value, ...values }: Values) {
  return {
    ...values,
    organization_id: optionalId(values.organization_id),
    contact_id: optionalId(values.contact_id),
    value_cents: Math.round(Number(value) * 100),
    probability: Number(values.probability),
    expected_close_date: values.expected_close_date || null,
    actual_close_date: isClosed(values.stage) ? values.actual_close_date || null : null,
  };
}

// A new stage brings its usual probability; going back restores the deal's own
function stageChange(deal: Deal | undefined, next: Stage) {
  if (deal && deal.stage === next) {
    return {
      probability: String(deal.probability),
      actual_close_date: deal.actual_close_date ?? "",
    };
  }
  return {
    probability: String(stageInfo(next).probability),
    actual_close_date: closeDateFor(next),
  };
}

const contactLabel = (contact: Contact) =>
  contact.organization_name ? `${contact.name} (${contact.organization_name})` : contact.name;

const validValue = (v: string) => (v !== "" && Number(v) >= 0) || "Enter an amount of zero or more";

const validProbability = (v: string) =>
  (v !== "" && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100) ||
  "Enter a whole number from 0 to 100";
