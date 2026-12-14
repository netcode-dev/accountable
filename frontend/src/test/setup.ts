import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// jsdom has no layout, which charts and dialogs expect
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

afterEach(cleanup);

// jsdom has no media queries. Tests change the device's setting through this one
export const deviceDark = Object.assign(new EventTarget(), { matches: false });
vi.stubGlobal("matchMedia", () => deviceDark);

// Radix dropdowns use pointer and scroll methods jsdom lacks
Element.prototype.hasPointerCapture = () => false;
Element.prototype.releasePointerCapture = () => {};
Element.prototype.scrollIntoView = () => {};
