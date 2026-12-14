import type { Page } from "@playwright/test";
import { expect } from "./fixtures";

export const ROUTES = [
  "/",
  "/organizations",
  "/organizations/1",
  "/contacts",
  "/contacts/1",
  "/deals",
  "/deals/1",
  "/pipeline",
];

// Every route and everything that opens over one, each with a way to get there
export const SCREENS: Record<string, (page: Page) => Promise<void>> = {
  ...Object.fromEntries(ROUTES.map((path) => [`route ${path}`, (page: Page) => visit(page, path)])),
  "form dialog": async (page) => {
    await visit(page, "/");
    await page.getByRole("button", { name: "Add deal" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  },
  "form errors": async (page) => {
    await visit(page, "/");
    await page.getByRole("button", { name: "Add deal" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
  },
  dropdown: async (page) => {
    await visit(page, "/");
    await page.getByRole("button", { name: "Add deal" }).click();
    await page.getByRole("combobox", { name: "Stage" }).click();
    await page.getByRole("option", { name: "Proposal" }).hover();
  },
  "delete confirmation": async (page) => {
    await visit(page, "/deals");
    await page.getByRole("button", { name: /^Delete / }).first().click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
  },
  "row hover": async (page) => {
    await visit(page, "/deals");
    await page.getByRole("button", { name: /^Delete / }).first().hover();
  },
  "filtered contacts": async (page) => {
    await visit(page, "/contacts");
    await page.getByRole("button", { name: "Customer", exact: true }).click();
  },
  "line tooltip": async (page) => {
    await visit(page, "/");
    await page.getByRole("region", { name: "Revenue won", exact: true }).locator(".recharts-line-dots circle").nth(5).hover();
    await expect(page.locator(".recharts-default-tooltip").first()).toBeVisible();
  },
  "bar tooltip": async (page) => {
    await visit(page, "/");
    await page.getByRole("region", { name: "Deals won", exact: true }).locator(".recharts-bar-rectangle").nth(5).hover();
    await expect(page.locator(".recharts-default-tooltip").last()).toBeVisible();
  },
  "search results": async (page) => {
    await visit(page, "/");
    await page.getByRole("combobox", { name: "Search" }).fill("an");
    await page.getByRole("option").nth(1).hover();
  },
  "no search results": async (page) => {
    await visit(page, "/");
    await page.getByRole("combobox", { name: "Search" }).fill("zzzz");
    await expect(page.getByText("No matches")).toBeVisible();
  },
  "user menu": async (page) => {
    await visit(page, "/");
    await page.getByRole("button", { name: "Your account" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).hover();
  },
  "error notice": async (page) => {
    await visit(page, "/");
    // Saves fail inside the page, so the browser logs no failed request
    await page.evaluate(() => {
      const send = window.fetch;
      window.fetch = async (input, init) =>
        init?.method === "PATCH" ? new Response('{"detail":"The change was not saved"}', { status: 500 }) : send(input, init);
    });
    await page.getByRole("button", { name: "Mark done" }).first().click();
    await expect(page.getByRole("alert")).toBeVisible();
  },
};

export async function visit(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
}
