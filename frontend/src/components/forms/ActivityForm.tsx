import { useForm } from "react-hook-form";
import { useSave } from "../../api/hooks";
import type { Activity } from "../../api/types";
import { nowLocal } from "../../lib/format";
import { ACTIVITY_TYPES } from "../../lib/labels";
import Modal from "../Modal";
import { Field, FormShell, useSubmit } from "./fields";
import SelectInput from "./SelectInput";

export type ActivityParent = { contact_id: number } | { deal_id: number };

export default function ActivityForm({ activity, parent, onClose }: {
  activity?: Activity;
  parent: ActivityParent;
  onClose: () => void;
}) {
  const save = useSave("activities", activity?.id);
  const form = useForm({
    defaultValues: {
      type: (activity?.type ?? "note") as string,
      description: activity?.description ?? "",
      occurred_at: activity?.occurred_at.slice(0, 16) ?? nowLocal(),
      follow_up_date: activity?.follow_up_date ?? "",
      done: activity?.done ?? false,
    },
  });
  const { dirtyFields, errors } = form.formState;
  const { submit, busy } = useSubmit(
    form,
    ({ occurred_at, ...values }) =>
      save.mutateAsync({
        ...values,
        follow_up_date: values.follow_up_date || null,
        // An untouched time is left as it is, keeping its seconds
        ...(dirtyFields.occurred_at && occurred_at ? { occurred_at } : {}),
        ...(activity ? {} : parent),
      }),
    onClose,
  );

  return (
    <Modal title={activity ? "Edit activity" : "Log activity"} onClose={onClose}>
      <FormShell onSubmit={submit} onCancel={onClose} busy={busy} error={errors.root?.message}>
        <Field label="Type" error={errors.type?.message}>
          <SelectInput
            control={form.control}
            name="type"
            label="Type"
            options={(["note", "call", "email"] as const).map((type) => [type, ACTIVITY_TYPES[type]])}
          />
        </Field>
        <Field label="When" error={errors.occurred_at?.message}>
          <input
            className="input"
            type="datetime-local"
            {...form.register("occurred_at", { required: "Enter when it happened" })}
          />
        </Field>
        <Field label="Description" error={errors.description?.message} wide>
          <textarea
            className="input"
            rows={3}
            {...form.register("description", { validate: (v) => !!v.trim() || "Enter a description" })}
          />
        </Field>
        <Field label="Follow-up date" error={errors.follow_up_date?.message}>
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
