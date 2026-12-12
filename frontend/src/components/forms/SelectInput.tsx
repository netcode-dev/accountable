import { Check, ChevronDown } from "lucide-react";
import { Select } from "radix-ui";
import { useController, type Control, type FieldValues, type Path } from "react-hook-form";

// Radix items cannot hold an empty value, so "no choice" has a stand-in
const NONE = "none";

export default function SelectInput<T extends FieldValues>({
  control,
  name,
  label,
  options,
  onChange,
}: {
  control: Control<T>;
  name: Path<T>;
  label: string;
  options: [value: string | number, label: string][];
  onChange?: (value: string) => void;
}) {
  const {
    field: { value, onChange: setValue, ref },
  } = useController({ control, name });

  return (
    <Select.Root
      value={String(value) || NONE}
      onValueChange={(next) => {
        // Radix reports an empty value while options register inside a form
        if (!next) return;
        const chosen = next === NONE ? "" : next;
        setValue(chosen);
        onChange?.(chosen);
      }}
    >
      <Select.Trigger
        ref={ref}
        className="input flex items-center justify-between gap-2 text-left"
        aria-label={label}
      >
        <span className="truncate">
          <Select.Value />
        </span>
        <ChevronDown className="text-slate size-4 flex-none" aria-hidden />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={4}
          className="z-50 max-h-72 w-(--radix-select-trigger-width) overflow-hidden rounded-lg bg-menu shadow-lg"
        >
          <Select.Viewport className="p-1">
            {options.map(([value, text]) => (
              <Select.Item
                key={value}
                value={String(value) || NONE}
                className="data-highlighted:bg-menu-hover flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 outline-none"
              >
                <Select.ItemText>{text}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check className="size-4" aria-hidden />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
