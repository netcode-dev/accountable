import { useForm } from "react-hook-form";
import { useSave } from "../../api/hooks";
import type { Activity } from "../../api/types";
import { nowLocal } from "../../lib/format";
import { ACTIVITY_TYPES } from "../../lib/labels";
import Modal from "../Modal";
import { Field, FormShell, useSubmit } from "./fields";
import SelectInput from "./SelectInput";

export type ActivityParent = { contact_id: number } | { deal_id: number };

export default function ActivityForm({
  activity,
  parent,
  onClose,
}: {
  activity?: Activity;
  parent: ActivityParent;
  onClose: () => void;
}) {
  const save = useSave("activities", activity?.id);
  const form = useForm({ defaultValues: defaults(activity) });
  const { dirtyFields, errors } = form.formState;
  const { submit, busy } = useSubmit(
    form,
    (values) =>
      save.mutateAsync({
        ...payload(values, !!dirtyFields.occurred_at),
        ...(activity ? {} : parent),
      }),
    onClose,
  );

  return (
    <Modal title={activity ? "Edit activity" : "Log activity"} onClose={onClose}>
      <FormShell onSubmit={submit} onCancel={onClose} busy={busy} error={errors.root}>
        <Field label="Type" error={errors.type}>
          <SelectInput
            control={form.control}
            name="type"
            label="Type"
            options={(["note", "call", "email"] as const).map((type) => [
              type,
              ACTIVITY_TYPES[type],
            ])}
          />
        </Field>
        <Field label="When" error={errors.occurred_at}>
          <input
            className="input"
            type="datetime-local"
            {...form.register("occurred_at", { required: "Enter when it happened" })}
          />
        </Field>
        <Field label="Description" error={errors.description} wide>
          <textarea
            className="input"
            rows={3}
            {...form.register("description", {
              validate: (v) => !!v.trim() || "Enter a description",
            })}
          />
        </Field>
        <Field label="Follow-up date" error={errors.follow_up_date}>
          <input className="input" type="date" {...form.register("follow_up_date")} />
        </Field>
        <label className="flex items-center gap-2 self-end py-2 font-semibold">
          <input type="checkbox" className="accent-sea-ink size-4" {...form.register("done")} />
          Done
        </label>
      </FormShell>
    </Modal>
  );
}

type Values = ReturnType<typeof defaults>;

function defaults(activity?: Activity) {
  return {
    type: (activity?.type ?? "note") as string,
    description: activity?.description ?? "",
    occurred_at: activity?.occurred_at.slice(0, 16) ?? nowLocal(),
    follow_up_date: activity?.follow_up_date ?? "",
    done: activity?.done ?? false,
  };
}

// An untouched time is left as it is, keeping its seconds
function payload({ occurred_at, ...values }: Values, timeChanged: boolean) {
  return {
    ...values,
    follow_up_date: values.follow_up_date || null,
    ...(timeChanged && occurred_at ? { occurred_at } : {}),
  };
}
