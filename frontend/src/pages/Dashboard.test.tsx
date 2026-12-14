import { screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import type { Dashboard } from "../api/types";
import { activity, deal, renderApp } from "../test/utils";
import { DashboardView } from "./Dashboard";

const months = Array.from({ length: 12 }, (_, i) => ({
  month: `2026-${String(i + 1).padStart(2, "0")}`,
  deals: i,
  revenue_cents: i * 100_000,
}));

const empty: Dashboard = {
  open_deals: 0,
  open_value_cents: 0,
  expected_revenue_cents: 0,
  months: months.map((m) => ({ ...m, deals: 0, revenue_cents: 0 })),
  funnel: ["new", "qualified", "proposal", "negotiation", "won"].map((stage) => ({
    stage: stage as "new",
    value_cents: 0,
  })),
  closing_soon: [],
  follow_ups: { overdue: [], upcoming: [] },
  recent_activity: [],
};

const region = (name: string) => screen.getByRole("region", { name });

test("figures, funnel and lists come from the data", () => {
  renderApp(
    <DashboardView
      figures={{
        ...empty,
        open_deals: 3,
        open_value_cents: 63_710_000,
        expected_revenue_cents: 23_972_000,
        months,
        funnel: empty.funnel.map((f, i) => ({ ...f, value_cents: (5 - i) * 100_000 })),
        closing_soon: [deal({ expected_close_date: "2020-01-01" })],
        follow_ups: {
          overdue: [activity({ description: "Send quote", follow_up_date: "2020-01-01" })],
          upcoming: [activity({ id: 2, description: "Book visit", follow_up_date: "2999-01-01" })],
        },
        recent_activity: [activity({ description: "Talked it through" })],
      }}
    />,
  );
  expect(region("Open pipeline")).toHaveTextContent("$637,100");
  expect(region("Expected revenue")).toHaveTextContent("$239,720");
  expect(region("Revenue won this month")).toHaveTextContent("$11,000$10,000 last month");
  expect(region("Deals won this month")).toHaveTextContent("1110 last month");
  expect(region("Sales funnel")).toHaveTextContent("New$5,000");
  expect(region("Sales funnel")).toHaveTextContent("Won$1,000");
  expect(within(region("Closing soon")).getByText("Late")).toBeVisible();
  const followUps = within(region("Follow-ups")).getAllByRole("listitem");
  expect(followUps[0]).toHaveTextContent("Send quote");
  expect(followUps[0]).toHaveTextContent("Overdue");
  expect(followUps[1]).not.toHaveTextContent("Overdue");
  expect(region("Recent activity")).toHaveTextContent("Talked it through");
  expect(followUps[0]).toHaveTextContent("Added by Test Person");
  expect(region("Recent activity")).toHaveTextContent("Added by Test Person");
});

test("empty lists say so", () => {
  renderApp(<DashboardView figures={empty} />);
  for (const text of ["No deals closing soon", "No follow-ups due", "No activity yet"]) {
    expect(screen.getByText(text)).toBeVisible();
  }
});
