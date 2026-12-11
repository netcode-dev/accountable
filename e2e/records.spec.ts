import { confirmDelete, create, day, expect, row, save, test } from "./fixtures";

const firstName = (page: import("@playwright/test").Page) => page.getByRole("row").nth(1).getByRole("cell").first();

test("organizations can be added, found, sorted, edited and deleted", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Aaa Test Org");
  await page.getByRole("textbox", { name: "Industry" }).fill("Testing");
  await save(page);

  await page.getByRole("button", { name: "Name", exact: true }).click();
  await expect(firstName(page)).toHaveText("Aaa Test Org");
  await page.getByRole("button", { name: "Name", exact: true }).click();
  await expect(firstName(page)).not.toHaveText("Aaa Test Org");

  await page.getByRole("searchbox").fill("aaa test");
  await expect(page.getByRole("row")).toHaveCount(2);
  await page.getByRole("button", { name: "Edit Aaa Test Org" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Aaa Test Org Ltd");
  await save(page);
  await page.reload();
  await expect(row(page, "Aaa Test Org Ltd")).toContainText("Testing");

  await page.getByRole("button", { name: "Delete Aaa Test Org Ltd" }).click();
  await confirmDelete(page, "0 contacts and 0 deals will be kept");
  await expect(row(page, "Aaa Test Org Ltd")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("row").nth(1)).toBeVisible();
  await expect(row(page, "Aaa Test Org Ltd")).toHaveCount(0);
});

test("contacts can be added, found, filtered, sorted, edited and deleted", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add contact" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Aaa Test Person");
  await page.getByRole("combobox", { name: "Organization" }).selectOption({ label: "Alder Foods" });
  await save(page);

  await page.getByRole("button", { name: "Name", exact: true }).click();
  await expect(firstName(page)).toHaveText("Aaa Test Person");
  const filter = page.getByRole("group", { name: "Status" });
  await filter.getByRole("button", { name: "Customer" }).click();
  await expect(row(page, "Aaa Test Person")).toHaveCount(0);
  await filter.getByRole("button", { name: "Lead" }).click();
  await expect(row(page, "Aaa Test Person")).toContainText("Alder Foods");

  await page.getByRole("searchbox").fill("aaa test");
  await page.getByRole("button", { name: "Edit Aaa Test Person" }).click();
  await expect(page.getByRole("combobox", { name: "Organization" })).not.toHaveValue("");
  await page.getByRole("combobox", { name: "Status" }).selectOption("qualified");
  await save(page);
  await expect(row(page, "Aaa Test Person")).toHaveCount(0);
  await filter.getByRole("button", { name: "Qualified" }).click();
  await page.reload();
  await expect(row(page, "Aaa Test Person")).toContainText("Qualified");

  await page.getByRole("button", { name: "Delete Aaa Test Person" }).click();
  await confirmDelete(page, "0 deals will be kept, without a main contact");
  await page.reload();
  await expect(page.getByRole("row").nth(1)).toBeVisible();
  await expect(row(page, "Aaa Test Person")).toHaveCount(0);
});

test("deals can be added, found, sorted, edited and deleted, and late ones stand out", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Aaa Test Deal");
  await page.getByRole("spinbutton", { name: "Value (US$)" }).fill("12500");
  await page.getByLabel("Expected close date").fill(day(-3));
  await save(page);

  await page.getByRole("button", { name: "Name", exact: true }).click();
  await expect(firstName(page)).toHaveText("Aaa Test Deal");
  await page.getByRole("searchbox").fill("aaa test");
  await expect(row(page, "Aaa Test Deal")).toContainText("$12,500");
  await expect(row(page, "Aaa Test Deal")).toContainText("10%");
  await expect(row(page, "Aaa Test Deal").getByText("Late")).toBeVisible();

  await page.getByRole("button", { name: "Edit Aaa Test Deal" }).click();
  await page.getByLabel("Expected close date").fill(day(30));
  await page.getByRole("combobox", { name: "Stage" }).selectOption("qualified");
  await expect(page.getByRole("spinbutton", { name: "Probability (%)" })).toHaveValue("25");
  await save(page);
  await page.reload();
  await expect(row(page, "Aaa Test Deal")).toContainText("Qualified");
  await expect(row(page, "Aaa Test Deal").getByText("Late")).toHaveCount(0);

  await page.getByRole("button", { name: "Delete Aaa Test Deal" }).click();
  // The stage change is the one activity on this deal
  await confirmDelete(page, "1 activity will be deleted with it");
  await page.reload();
  await expect(page.getByRole("row").nth(1)).toBeVisible();
  await expect(row(page, "Aaa Test Deal")).toHaveCount(0);
});

test("linked records can be followed, and outlive their organization", async ({ page, request }) => {
  const organization = await create(request, "organizations", { name: "Linked Org" });
  const contact = await create(request, "contacts", { name: "Linked Person", organization_id: organization.id });
  await create(request, "deals", { name: "Linked Deal", organization_id: organization.id, contact_id: contact.id });

  await page.goto(`/organizations/${organization.id}`);
  await expect(page.getByRole("region", { name: "Deals" })).toContainText("Linked Deal");
  await page.getByRole("link", { name: "Linked Person" }).click();
  await expect(page.getByRole("heading", { name: "Linked Person" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Linked Org" })).toBeVisible();
  await page.getByRole("link", { name: "Linked Deal" }).click();
  await expect(page.getByRole("heading", { name: "Linked Deal" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Linked Person" })).toBeVisible();

  await page.getByRole("link", { name: "Organizations" }).click();
  await page.getByRole("button", { name: "Delete Linked Org" }).click();
  await confirmDelete(page, "1 contact and 1 deal will be kept");
  await page.goto(`/contacts/${contact.id}`);
  await expect(page.getByRole("heading", { name: "Linked Person" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Details" })).toContainText("Not set");
});
