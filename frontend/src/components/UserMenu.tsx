import { Check, LogOut } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import { initials } from "../lib/initials";
import { applyTheme, savedTheme, THEMES, type Theme } from "../lib/theme";
import { useSession } from "./session";

const THEME_LABELS: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

const item =
  "flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none data-highlighted:bg-menu-hover";

export default function UserMenu() {
  const { me, signOut } = useSession();
  const [theme, setTheme] = useState(savedTheme);

  const choose = (next: string) => {
    applyTheme(next as Theme);
    setTheme(next as Theme);
  };

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="bg-selected text-selected-ink flex size-9 flex-none items-center justify-center rounded-full font-bold"
        aria-label="Your account"
      >
        {initials(me.name)}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="bg-menu text-ink z-30 w-60 rounded-xl p-1.5 shadow-lg"
        >
          <DropdownMenu.Label className="px-2.5 py-1.5 break-words">
            <p className="font-bold">{me.name}</p>
            <p className="hint">{me.email}</p>
          </DropdownMenu.Label>
          <DropdownMenu.Label className="hint px-2.5 pt-2 pb-1 font-bold">Theme</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={choose}>
            {THEMES.map((option) => (
              <DropdownMenu.RadioItem
                key={option}
                value={option}
                className={`${item} data-[state=checked]:bg-selected data-[state=checked]:text-selected-ink`}
              >
                {THEME_LABELS[option]}
                <DropdownMenu.ItemIndicator className="ml-auto">
                  <Check className="size-4" aria-hidden />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Item className={`${item} mt-2`} onSelect={signOut}>
            <LogOut className="size-4" aria-hidden />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
