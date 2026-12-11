import { expect, test } from "./fixtures";

test("starts on the dashboard with data in every section", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  for (const name of ["Closing soon", "Follow-ups", "Recent activity", "Sales funnel"]) {
    await expect(page.getByRole("region", { name }).getByRole("listitem").first()).toBeVisible();
  }
  await expect(page.getByRole("region", { name: "Revenue won", exact: true }).locator(".recharts-line-curve")).toBeVisible();
  await expect(page.getByRole("region", { name: "Deals won", exact: true }).locator(".recharts-bar-rectangle").first()).toBeVisible();

  for (const section of ["Organizations", "Contacts", "Deals"]) {
    await page.getByRole("link", { name: section }).click();
    await expect(page.getByRole("heading", { name: section })).toBeVisible();
    await expect(page.getByRole("row").nth(5)).toBeVisible();
  }
  await page.getByRole("link", { name: "Pipeline" }).click();
  await expect(page.getByRole("region", { name: "New column" }).getByRole("listitem").first()).toBeVisible();
});
