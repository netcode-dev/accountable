import { create, dollars, expect, save, test } from "./fixtures";

test("figures reflect a deal marked won, and match the board", async ({ page, request }) => {
  await create(request, "deals", { name: "Winner", value_cents: 50_000_00, stage: "negotiation" });
  await page.goto("/");
  const read = async (name: string) => dollars(await page.getByRole("region", { name, exact: true }).innerText());
  const funnelWon = async () =>
    dollars(await page.getByRole("region", { name: "Sales funnel" }).getByRole("listitem").last().innerText());
  const wonThisMonth = async () =>
    Number(await page.getByRole("region", { name: "Deals won this month" }).locator("p").first().innerText());
  const chartDots = () => page.locator(".recharts-line-dots circle").last().getAttribute("cy");

  await expect(page.getByRole("region", { name: "Open pipeline" })).toBeVisible();
  const before = {
    open: await read("Open pipeline"),
    expected: await read("Expected revenue"),
    revenue: await read("Revenue won this month"),
    deals: await wonThisMonth(),
    funnel: await funnelWon(),
  };
  await expect(page.locator(".recharts-line-dots circle")).toHaveCount(12);
  const dot = await chartDots();

  await page.getByRole("link", { name: "Deals" }).click();
  await page.getByRole("button", { name: "Edit Winner" }).click();
  await page.getByRole("combobox", { name: "Stage" }).selectOption("won");
  await save(page);
  await page.getByRole("link", { name: "Dashboard" }).click();

  await expect.poll(() => read("Open pipeline")).toBe(before.open - 50_000);
  expect(await read("Expected revenue")).toBe(before.expected - 37_500);
  expect(await read("Revenue won this month")).toBe(before.revenue + 50_000);
  expect(await wonThisMonth()).toBe(before.deals + 1);
  expect(await funnelWon()).toBe(before.funnel + 50_000);
  await expect.poll(chartDots).not.toBe(dot);

  await page.getByRole("link", { name: "Pipeline" }).click();
  expect(dollars(await page.getByTestId("open-value").innerText())).toBe(before.open - 50_000);
  expect(dollars(await page.getByTestId("expected-revenue").innerText())).toBe(before.expected - 37_500);
});
