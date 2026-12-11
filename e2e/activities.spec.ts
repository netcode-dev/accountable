import { confirmDelete, create, day, expect, save, test } from "./fixtures";

for (const parent of ["contact", "deal"] as const) {
  test(`a follow-up on a ${parent} can be logged, edited, completed and deleted`, async ({ page, request }) => {
    const record = await create(request, `${parent}s`, { name: `Followed ${parent}` });
    const description = `Ring the ${parent}`;
    await page.goto(`/${parent}s/${record.id}`);
    const timeline = page.getByRole("region", { name: "Timeline" });

    await page.getByRole("button", { name: "Log activity" }).click();
    await page.getByRole("combobox", { name: "Type" }).selectOption("call");
    await page.getByRole("textbox", { name: "Description" }).fill(description);
    await page.getByLabel("Follow-up date").fill(day(-1));
    await save(page);
    await expect(timeline.getByText(description)).toBeVisible();
    await expect(timeline.getByText("Overdue")).toBeVisible();

    await page.getByRole("link", { name: "Dashboard" }).click();
    const followUps = page.getByRole("region", { name: "Follow-ups" });
    const task = followUps.getByRole("listitem").filter({ hasText: description });
    await expect(task).toContainText("Overdue");

    await page.goto(`/${parent}s/${record.id}`);
    await page.getByRole("button", { name: `Edit ${description}` }).click();
    await page.getByRole("textbox", { name: "Description" }).fill(`${description} again`);
    await save(page);
    await expect(timeline.getByText(`${description} again`)).toBeVisible();

    await page.getByRole("link", { name: "Dashboard" }).click();
    await task.getByRole("button", { name: "Mark done" }).click();
    await expect(task).toHaveCount(0);

    await page.goto(`/${parent}s/${record.id}`);
    await expect(timeline.getByText("Follow-up done")).toBeVisible();
    await page.getByRole("button", { name: `Delete ${description} again` }).click();
    await confirmDelete(page, "Only this activity will be deleted");
    await expect(timeline.getByText("No activity yet")).toBeVisible();
  });
}

test("a stage change appears in the deal and contact timelines", async ({ page, request }) => {
  const contact = await create(request, "contacts", { name: "Stage Person" });
  const deal = await create(request, "deals", { name: "Stage Deal", contact_id: contact.id, stage: "proposal" });
  await page.goto("/deals");
  await page.getByRole("button", { name: "Edit Stage Deal" }).click();
  await page.getByRole("combobox", { name: "Stage" }).selectOption("negotiation");
  await save(page);

  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText("Moved from Proposal to Negotiation");
  await page.goto(`/contacts/${contact.id}`);
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText("Stage Deal");
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByRole("region", { name: "Recent activity" }).getByRole("listitem").first()).toContainText(
    "Moved from Proposal to Negotiation",
  );
});
