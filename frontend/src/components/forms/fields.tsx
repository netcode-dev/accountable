import { useState, type FormEvent, type ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { ApiError } from "../../api/client";

// Any error object from React Hook Form, or none
type FieldError = { message?: string } | undefined;

export function Field({
  label,
  error,
  children,
  wide,
}: {
  label: string;
  error?: FieldError;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <label className="block">
        <span className="hint mb-1 block font-semibold">{label}</span>
        {children}
      </label>
      {error?.message && (
        <p role="alert" className="text-raspberry mt-1 text-xs font-bold">
          {error.message}
        </p>
      )}
    </div>
  );
}

export function FormShell({
  children,
  error,
  busy,
  onSubmit,
  onCancel,
}: {
  children: ReactNode;
  error?: FieldError;
  busy: boolean;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
}) {
  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid grid-cols-2 gap-3">{children}</div>
      {error?.message && (
        <p role="alert" className="text-raspberry mt-3 font-bold">
          {error.message}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn btn-quiet" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          Save
        </button>
      </div>
    </form>
  );
}

// Server errors land beside their field, or at the foot of the form
export function useSubmit<T extends FieldValues>(
  form: UseFormReturn<T>,
  save: (values: T) => Promise<unknown>,
  done: () => void,
) {
  const [busy, setBusy] = useState(false);

  const submit = form.handleSubmit(async (values) => {
    setBusy(true);
    try {
      await save(values);
      done();
    } catch (error) {
      const fields = error instanceof ApiError ? Object.entries(error.fields) : [];
      const known = fields.filter(([name]) => name in values);
      known.forEach(([name, message]) => form.setError(name as Path<T>, { message }));
      if (!known.length) form.setError("root", { message: (error as Error).message });
    } finally {
      setBusy(false);
    }
  });

  return { submit, busy };
}

export const nameRules = { validate: (value: string) => !!value.trim() || "Enter a name" };

export const optionalId = (value: string) => (value ? Number(value) : null);
