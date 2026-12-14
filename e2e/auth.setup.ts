import { expect, signIn, test } from "./fixtures";

test("sign in", async ({ page }) => {
  await page.goto("/");
  await signIn(page);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.context().storageState({ path: "test-results/signed-in.json" });
});
