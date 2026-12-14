import { create, expect, test } from "./fixtures";

const KINDS = [
  { resource: "organizations", name: "Quillfeather Org", part: "LLFEATHER OR" },
  { resource: "contacts", name: "Ottoline Quillfeather", part: "toline QUILL" },
  { resource: "deals", name: "Quillfeather Deal", part: "feather dEAL" },
];

for (const { resource, name, part } of KINDS) {
  test(`search opens ${resource} by mouse and keyboard`, async ({ page, request }) => {
    const record = await create(request, resource, { name });
    const box = page.getByRole("combobox", { name: "Search" });
    const result = page.getByRole("option", { name });
    const heading = page.getByRole("heading", { level: 1, name });

    await page.goto("/");
    await box.fill(part);
    await result.click();
    await expect(heading).toBeVisible();
    await expect(box).toHaveValue("");
    expect(new URL(page.url()).pathname).toBe(`/${resource}/${record.id}`);

    await page.getByRole("link", { name: "Dashboard" }).click();
    await box.fill(part);
    await expect(result).toBeVisible();
    await box.press("ArrowDown");
    await box.press("Enter");
    await expect(heading).toBeVisible();
    await expect(page.getByRole("listbox")).toBeHidden();
  });
}

test("search says when nothing matches, and Escape closes it", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("combobox", { name: "Search" });
  await box.fill("no such record");
  await expect(page.getByText("No matches")).toBeVisible();
  await box.press("Escape");
  await expect(page.getByText("No matches")).toBeHidden();
});
