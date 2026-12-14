import type { Page } from "@playwright/test";
import { chooseTheme, expect, test } from "./fixtures";
import { ROUTES, SCREENS, visit } from "./screens";

const LIGHT_PAGE = "rgb(240, 244, 245)";
const DARK_PAGE = "rgb(4, 35, 46)";

const pageColor = (page: Page) => expect(page.locator("body"));

test("starts light, even when the device prefers dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await visit(page, "/");
  await pageColor(page).toHaveCSS("background-color", LIGHT_PAGE);
  await page.getByRole("button", { name: "Your account" }).click();
  await expect(page.getByRole("menuitemradio", { name: "Light" })).toBeChecked();
});

test("a dark page is marked dark before the app loads", async ({ page }) => {
  await visit(page, "/");
  await chooseTheme(page, "Dark");

  await page.route("**/src/main.tsx*", (route) => route.fulfill({ contentType: "text/javascript", body: "" }));
  await page.reload();
  await expect(page.locator("#root")).toBeEmpty();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
});

test("the menu is on every page", async ({ page }) => {
  for (const path of ROUTES) {
    await visit(page, path);
    await expect(page.getByRole("button", { name: "Your account" })).toBeInViewport();
  }
});

test("dialogs, menus, charts, tooltips and notices use the dark colors", async ({ page }) => {
  await visit(page, "/");
  await chooseTheme(page, "Dark");
  const background = (locator: string) => expect(page.locator(locator).first());

  const chart = page.getByRole("region", { name: "Revenue won", exact: true });
  await expect(chart.locator(".recharts-cartesian-grid line").first()).toHaveCSS("stroke", "rgb(18, 50, 61)");
  await expect(chart.locator(".recharts-cartesian-axis-tick-value").first()).toHaveCSS("fill", "rgb(143, 169, 179)");

  await SCREENS["line tooltip"](page);
  await background(".recharts-default-tooltip").toHaveCSS("background-color", "rgb(0, 0, 0)");
  await SCREENS.dropdown(page);
  await background("[role=dialog]").toHaveCSS("background-color", "rgb(0, 0, 0)");
  await background("[role=listbox]").toHaveCSS("background-color", DARK_PAGE);
  await SCREENS["error notice"](page);
  await background("[role=alert]").toHaveCSS("color", "rgb(0, 0, 0)");
});

// Visible text whose contrast with what is behind it falls short of WCAG AA
function lowContrastText(page: Page) {
  return page.evaluate(() => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    // Painting a color resolves any CSS color format, and blends it over what is there
    const paint = (colors: string[]) => {
      for (const color of colors) {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
      }
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const backgrounds = (element: Element | null): string[] =>
      element ? [...backgrounds(element.parentElement), getComputedStyle(element).backgroundColor] : [];

    // An open dialog or menu covers the rest of the page
    const layer = [...document.querySelectorAll("[role=listbox], [role=menu], [role=dialog], [role=alertdialog]")].pop();
    const elements = [...(layer ?? document.body).querySelectorAll<Element>("*")];
    return elements.flatMap((element) => {
      const text = [...element.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent);
      const content = text.join("").trim();
      const box = element.getBoundingClientRect();
      const disabled = element.closest(":disabled");
      if (!content || box.width <= 1 || disabled || !element.checkVisibility({ visibilityProperty: true })) return [];

      const style = getComputedStyle(element);
      const color = element instanceof SVGElement ? style.fill : style.color;
      const behind = ["#000", ...backgrounds(element)];
      const [high, low] = [luminance(paint([...behind, color])), luminance(paint(behind))].sort((a, b) => b - a);
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      const ratio = (high + 0.05) / (low + 0.05);
      return ratio < (large ? 3 : 4.5) ? [`${content} (${ratio.toFixed(2)})`] : [];
    });
  });
}

test("all visible text meets AA contrast in dark mode", async ({ page }) => {
  test.slow();
  await visit(page, "/");
  await chooseTheme(page, "Dark");
  for (const [name, open] of Object.entries(SCREENS)) {
    await open(page);
    expect.soft(await lowContrastText(page), name).toEqual([]);
  }
});

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the sign-in screen follows the choice and meets AA contrast", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("accountable-theme", "dark"));
    await page.goto("/");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await pageColor(page).toHaveCSS("background-color", DARK_PAGE);
    expect(await lowContrastText(page)).toEqual([]);
  });
});
