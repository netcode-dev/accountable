import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { applyTheme, savedTheme, THEME_KEY } from "./theme";

const root = document.documentElement;

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

test("light is the default, and only a saved dark is dark", () => {
  expect(savedTheme()).toBe("light");
  localStorage.setItem(THEME_KEY, "blue");
  expect(savedTheme()).toBe("light");
  localStorage.setItem(THEME_KEY, "dark");
  expect(savedTheme()).toBe("dark");
});

test("applying a mode marks the page and remembers it", () => {
  applyTheme("dark");
  expect(root.dataset.theme).toBe("dark");
  expect(root.style.colorScheme).toBe("dark");
  expect(savedTheme()).toBe("dark");

  applyTheme("light");
  expect(root.dataset.theme).toBe("light");
  expect(root.style.colorScheme).toBe("");
  expect(savedTheme()).toBe("light");
});

test("blocked storage does not stop the mode from applying", () => {
  const blocked = () => {
    throw new Error("Storage is blocked");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);

  expect(savedTheme()).toBe("light");
  applyTheme("dark");
  expect(root.dataset.theme).toBe("dark");
});
