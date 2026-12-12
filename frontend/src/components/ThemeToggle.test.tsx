import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { savedTheme, THEME_KEY } from "../lib/theme";
import ThemeToggle from "./ThemeToggle";

beforeEach(() => localStorage.clear());

const toggle = () => screen.getByRole("switch", { name: "Dark mode" });

test("the switch shows the saved mode", () => {
  localStorage.setItem(THEME_KEY, "dark");
  render(<ThemeToggle />);
  expect(toggle()).toBeChecked();
});

test("a click changes the mode and saves it", async () => {
  render(<ThemeToggle />);
  expect(toggle()).not.toBeChecked();

  await userEvent.click(toggle());
  expect(toggle()).toBeChecked();
  expect(savedTheme()).toBe("dark");

  await userEvent.click(toggle());
  expect(toggle()).not.toBeChecked();
  expect(savedTheme()).toBe("light");
});
