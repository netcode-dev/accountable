import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { savedTheme, THEME_KEY } from "../lib/theme";
import { me, renderApp } from "../test/utils";
import { createQueryClient } from "../api/hooks";
import UserMenu from "./UserMenu";

const user = userEvent.setup({ delay: null });

beforeEach(() => localStorage.clear());

async function openMenu(signOut = () => {}) {
  renderApp(<UserMenu />, createQueryClient(), "/", { me, signOut });
  await user.click(screen.getByRole("button", { name: "Your account" }));
}

const choice = (name: string) => screen.getByRole("menuitemradio", { name });

test("shows the initials, name and email", async () => {
  await openMenu();
  expect(screen.getByText("TP")).toBeVisible();
  expect(screen.getByText(me.name)).toBeVisible();
  expect(screen.getByText(me.email)).toBeVisible();
});

test("marks the saved theme, and saves a new one", async () => {
  localStorage.setItem(THEME_KEY, "dark");
  await openMenu();
  expect(choice("Dark")).toBeChecked();

  await user.click(choice("System"));
  expect(savedTheme()).toBe("system");
  await user.click(screen.getByRole("button", { name: "Your account" }));
  expect(choice("System")).toBeChecked();
});

test("signs out", async () => {
  const signOut = vi.fn();
  await openMenu(signOut);
  await user.click(screen.getByRole("menuitem", { name: "Sign out" }));
  expect(signOut).toHaveBeenCalledOnce();
});
