import { card, cardNames, column, create, dollars, drag, expect, row, save, test } from "./fixtures";

test("dragging a card to another column changes the stage, probability and totals", async ({ page, request }) => {
  await create(request, "deals", { name: "Drag Me", value_cents: 100_000_00 });
  await page.goto("/pipeline");
  const openValue = page.getByTestId("open-value");
  const expected = page.getByTestId("expected-revenue");
  const open = dollars(await openValue.innerText());
  const before = dollars(await expected.innerText());
  const proposal = await column(page, "Proposal").getByText(/^Expected/).innerText();

  await drag(page, card(page, "Drag Me"), column(page, "Proposal").getByRole("listitem").first(), "top");

  const moved = card(column(page, "Proposal"), "Drag Me");
  await expect(moved).toContainText("50%");
  // Open to open keeps the open value and lifts expected revenue by 40%
  expect(dollars(await openValue.innerText())).toBe(open);
  await expect.poll(async () => dollars(await expected.innerText())).toBe(before + 40_000);
  expect(dollars(await column(page, "Proposal").getByText(/^Expected/).innerText())).toBe(dollars(proposal) + 50_000);

  await drag(page, moved, column(page, "Won").getByRole("listitem").first(), "top");
  await expect(card(column(page, "Won"), "Drag Me")).toContainText("100%");
  await expect.poll(async () => dollars(await openValue.innerText())).toBe(open - 100_000);

  await page.reload();
  await expect(card(column(page, "Won"), "Drag Me")).toBeVisible();
  await page.getByRole("link", { name: "Deals" }).click();
  await expect(row(page, "Drag Me")).toContainText("Won");
  await expect(row(page, "Drag Me")).toContainText("100%");
});

test("a card stays where it is dropped, in its own column or an empty one", async ({ page, request }) => {
  // Empty one column
  const deals = await (await request.get("/api/deals")).json();
  for (const deal of deals.filter((d: { stage: string }) => d.stage === "negotiation")) {
    await request.delete(`/api/deals/${deal.id}`);
  }
  for (const name of ["Order C", "Order B", "Order A"]) await create(request, "deals", { name });
  await page.goto("/pipeline");
  const top = async () => (await cardNames(page, "New")).slice(0, 3);
  await expect.poll(top).toEqual(["Order A", "Order B", "Order C"]);

  // Down the column
  await drag(page, card(page, "Order A"), card(page, "Order C"));
  await expect.poll(top).toEqual(["Order B", "Order C", "Order A"]);
  await page.reload();
  await expect.poll(top).toEqual(["Order B", "Order C", "Order A"]);

  // And back up
  await drag(page, card(page, "Order A"), card(page, "Order C"));
  await expect.poll(top).toEqual(["Order B", "Order A", "Order C"]);

  // Into the middle of another column
  const qualified = await cardNames(page, "Qualified");
  await drag(page, card(page, "Order B"), card(column(page, "Qualified"), qualified[1]!), "top");
  await expect.poll(async () => (await cardNames(page, "Qualified")).indexOf("Order B")).toBe(1);

  // Into the empty column, anywhere in it
  await drag(page, card(page, "Order C"), column(page, "Negotiation"), "bottom");
  await expect(card(column(page, "Negotiation"), "Order C")).toContainText("75%");
  await page.reload();
  await expect(card(column(page, "Negotiation"), "Order C")).toBeVisible();
  expect((await cardNames(page, "Qualified"))[1]).toBe("Order B");
});

test("a deal added in a column starts at that stage", async ({ page }) => {
  await page.goto("/pipeline");
  await page.getByRole("button", { name: "Add deal to Proposal" }).click();
  await expect(page.getByRole("combobox", { name: "Stage" })).toHaveText("Proposal");
  await page.getByRole("textbox", { name: "Name" }).fill("Column Deal");
  await save(page);
  await expect(card(column(page, "Proposal"), "Column Deal")).toContainText("50%");
  expect((await cardNames(page, "Proposal"))[0]).toBe("Column Deal");
  await card(page, "Column Deal").getByRole("button", { name: "Column Deal", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Column Deal" })).toBeVisible();
});
