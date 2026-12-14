import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { deviceDark } from "../test/setup";
import { applyTheme, followDevice, savedTheme, THEME_KEY } from "./theme";

const root = document.documentElement;

beforeEach(() => localStorage.clear());
afterEach(() => {
  deviceDark.matches = false;
});

function setDevice(dark: boolean) {
  deviceDark.matches = dark;
  deviceDark.dispatchEvent(new Event("change"));
}
afterEach(() => vi.restoreAllMocks());

test("light is the default, and an unknown choice counts as none", () => {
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

test("System follows the device, and changes with it", () => {
  const stop = followDevice();
  setDevice(true);
  applyTheme("system");
  expect(root.dataset.theme).toBe("dark");

  setDevice(false);
  expect(root.dataset.theme).toBe("light");
  setDevice(true);
  expect(root.dataset.theme).toBe("dark");
  expect(savedTheme()).toBe("system");
  stop();
});

test("a chosen mode ignores the device", () => {
  const stop = followDevice();
  applyTheme("light");
  setDevice(true);
  expect(root.dataset.theme).toBe("light");
  stop();
});
