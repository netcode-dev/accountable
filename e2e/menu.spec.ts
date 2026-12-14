import type { Page } from "@playwright/test";
import { chooseTheme, expect, PERSON, test } from "./fixtures";

const LIGHT_PAGE = "rgb(240, 244, 245)";
const DARK_PAGE = "rgb(4, 35, 46)";

const pageColor = (page: Page) => expect(page.locator("body"));

test("the menu shows who is signed in", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Your account" });
  await expect(button).toHaveText("TP");
  await button.click();
  await expect(page.getByRole("menu")).toContainText(PERSON.name);
  await expect(page.getByRole("menu")).toContainText(PERSON.email);
});

test("Light and Dark are remembered across reloads", async ({ page }) => {
  await page.goto("/");
  for (const [theme, color] of [["Dark", DARK_PAGE], ["Light", LIGHT_PAGE]] as const) {
    await chooseTheme(page, theme);
    await pageColor(page).toHaveCSS("background-color", color);
    await page.reload();
    await pageColor(page).toHaveCSS("background-color", color);
  }
});

test("System follows the device, also while the app is open", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await chooseTheme(page, "System");
  await pageColor(page).toHaveCSS("background-color", DARK_PAGE);
  await page.emulateMedia({ colorScheme: "light" });
  await pageColor(page).toHaveCSS("background-color", LIGHT_PAGE);

  // Marked dark before the app loads
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("**/src/main.tsx*", (route) => route.fulfill({ contentType: "text/javascript", body: "" }));
  await page.reload();
  await expect(page.locator("#root")).toBeEmpty();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("signing out returns to sign-in, and going back shows no data", async ({ page }) => {
  await page.goto("/organizations");
  await expect(page.getByRole("row").nth(1)).toBeVisible();
  await page.getByRole("link", { name: "Contacts" }).click();
  await expect(page.getByRole("row").nth(1)).toBeVisible();

  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  const signInButton = page.getByRole("button", { name: "Sign in" });
  await expect(signInButton).toBeVisible();

  await page.goBack();
  await expect(signInButton).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(0);
  await page.reload();
  await expect(signInButton).toBeVisible();
});
