import { expect, test as base, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { PERSON } from "../scripts/auth-stub.js";

export { PERSON };

// The stand-in for Supabase Auth, as playwright.config.ts starts it
export const AUTH_URL = "http://127.0.0.1:8766";

export async function signIn(page: Page, password = PERSON.password) {
  await page.getByLabel("Email").fill(PERSON.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function chooseTheme(page: Page, theme: "Light" | "Dark" | "System") {
  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("menuitemradio", { name: theme }).click();
  await expect(page.getByRole("menu")).toBeHidden();
}

async function accessToken(request: APIRequestContext) {
  const response = await request.post(`${AUTH_URL}/auth/v1/token?grant_type=password`, {
    data: { email: PERSON.email, password: PERSON.password },
  });
  return (await response.json()).access_token as string;
}

// Every test fails on a console error, or a request that leaves this computer
export const test = base.extend<{ expectedErrors: RegExp[] }>({
  // Console errors a test causes on purpose
  expectedErrors: [[], { option: true }],
  page: async ({ page, baseURL, expectedErrors }, use) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      const text = message.text();
      if (message.type() === "error" && !expectedErrors.some((known) => known.test(text))) problems.push(text);
    });
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("request", (request) => {
      const url = request.url();
      const allowed = [baseURL!, AUTH_URL, "data:"].some((start) => url.startsWith(start));
      if (!allowed) problems.push(`External request: ${url}`);
    });
    await use(page);
    expect(problems).toEqual([]);
  },
  // API calls made by a test are signed in too
  request: async ({ playwright, baseURL }, use) => {
    const anonymous = await playwright.request.newContext();
    const token = await accessToken(anonymous);
    await anonymous.dispose();
    const request = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    });
    await use(request);
    await request.dispose();
  },
});

export { expect };

export const dollars = (text: string) => Number(text.match(/\$[\d,]+/)![0].replace(/[$,]/g, ""));

// A date a number of days from today, as the date inputs take it
export function day(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

export async function create(request: APIRequestContext, resource: string, data: object) {
  const response = await request.post(`/api/${resource}`, { data });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

export const row = (page: Page, name: string) => page.getByRole("row").filter({ hasText: name });

export async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

export async function save(page: Page) {
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

export async function confirmDelete(page: Page, warning: string) {
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText(warning);
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog).toBeHidden();
}

export const column = (page: Page, stage: string) => page.getByRole("region", { name: `${stage} column` });

export const card = (scope: Page | Locator, name: string) => scope.getByRole("listitem", { name, exact: true });

export const cardNames = (page: Page, stage: string) =>
  column(page, stage)
    .getByRole("listitem")
    .evaluateAll((cards) => cards.map((c) => c.getAttribute("aria-label")));

// dnd-kit needs the mouse to travel in steps, and the save to finish
export async function drag(page: Page, source: Locator, target: Locator, edge: "top" | "middle" | "bottom" = "middle") {
  await target.scrollIntoViewIfNeeded();
  const from = (await source.boundingBox())!;
  const to = (await target.boundingBox())!;
  const y = { top: to.y + 8, middle: to.y + to.height / 2, bottom: to.y + to.height - 8 }[edge];
  const saved = page.waitForResponse((r) => r.url().endsWith("/move"));
  await page.mouse.move(from.x + from.width / 2, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 12, from.y + 20, { steps: 4 });
  await page.mouse.move(to.x + to.width / 2, y, { steps: 20 });
  await page.mouse.move(to.x + to.width / 2, y + 1, { steps: 2 });
  await page.mouse.up();
  expect((await saved).ok()).toBeTruthy();
}
