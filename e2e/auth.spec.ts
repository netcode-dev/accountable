import { create, expect, PERSON, signIn, test } from "./fixtures";
import { ROUTES } from "./screens";

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("every page shows the sign-in screen", async ({ page }) => {
    for (const path of ROUTES) {
      await page.goto(path);
      await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
      expect(new URL(page.url()).pathname).toBe(path);
    }
  });

  test("every API route but health refuses", async ({ playwright, baseURL }) => {
    const anonymous = await playwright.request.newContext({ baseURL });
    for (const path of ["organizations", "contacts", "deals", "dashboard", "me", "organizations/1"]) {
      expect((await anonymous.get(`/api/${path}`)).status(), path).toBe(401);
    }
    expect((await anonymous.post("/api/organizations", { data: { name: "No" } })).status()).toBe(401);
    expect((await anonymous.get("/api/health")).status()).toBe(200);
    await anonymous.dispose();
  });

  test.describe("with a wrong password", () => {
    // The browser reports the refused sign-in itself
    test.use({ expectedErrors: [/status of 400/] });

    test("it is refused, and the right one opens the page asked for", async ({ page }) => {
      await page.goto("/contacts");
      await signIn(page, "not-the-password");
      await expect(page.getByRole("alert")).toHaveText("Email or password is incorrect");

      await signIn(page, PERSON.password);
      await expect(page.getByRole("heading", { name: "Contacts" })).toBeVisible();
      await page.reload();
      await expect(page.getByRole("heading", { name: "Contacts" })).toBeVisible();
    });
  });
});

test("new records say who added them, and sample ones say so", async ({ page, request }) => {
  const contact = await create(request, "contacts", { name: "Added Here" });
  await page.goto(`/contacts/${contact.id}`);
  const details = page.getByRole("region", { name: "Details" });
  await expect(details).toContainText(`Added by${PERSON.name}`);
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByRole("textbox", { name: "Description" }).fill("Said hello");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline).toContainText(`Added by ${PERSON.name}`);

  await page.goto("/contacts/1");
  await expect(details).toContainText("Added bySample data");
  await expect(timeline.getByRole("listitem").first()).toContainText("Sample data");
});
