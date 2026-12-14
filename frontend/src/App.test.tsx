import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { createQueryClient } from "./api/hooks";
import type { Dashboard } from "./api/types";
import App from "./App";
import { activity, contact, deal, mockApi, organization, renderApp } from "./test/utils";

const user = userEvent.setup({ delay: null });

const dashboard: Dashboard = {
  open_deals: 1,
  open_value_cents: 100_000,
  expected_revenue_cents: 10_000,
  months: Array.from({ length: 12 }, (_, i) => ({
    month: `2026-${String(i + 1).padStart(2, "0")}`,
    deals: 1,
    revenue_cents: 50_000,
  })),
  funnel: (["new", "qualified", "proposal", "negotiation", "won"] as const).map((stage) => ({
    stage,
    value_cents: 100_000,
  })),
  closing_soon: [deal({ expected_close_date: "2030-01-01" })],
  follow_ups: { overdue: [], upcoming: [] },
  recent_activity: [activity()],
};

const acme = organization();
const ann = contact();
const rollout = deal({ organization_id: 1, organization_name: "Acme", contact_id: 1 });

const lists = {
  "GET dashboard": dashboard,
  "GET organizations": [acme],
  "GET contacts": [ann, contact({ id: 2, name: "Bo Chen", status: "customer" })],
  "GET deals": [rollout],
};

const visit = (path: string, replies: Record<string, unknown> = {}) => {
  const calls = mockApi({ ...lists, ...replies });
  renderApp(<App />, createQueryClient(), path);
  return calls;
};

const sent = (calls: ReturnType<typeof mockApi>, method: string, path: string) =>
  waitFor(() => {
    const call = calls.find((c) => c.method === method && c.path === path);
    expect(call).toBeDefined();
    return call!;
  });

const choose = async (name: string, option: string) => {
  await user.click(await screen.findByRole("combobox", { name }));
  await user.click(await screen.findByRole("option", { name: option }));
};

test("the sidebar leads to every section", async () => {
  visit("/");
  expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeVisible();
  await user.click(screen.getByRole("link", { name: "Organizations" }));
  expect(await screen.findByRole("heading", { name: "Organizations" })).toBeVisible();
  await user.click(screen.getByRole("link", { name: "Pipeline" }));
  expect(await screen.findByRole("heading", { name: "Pipeline" })).toBeVisible();
});

test("an unknown address says the page is not found", async () => {
  visit("/nowhere");
  expect(await screen.findByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("an organization can be added", async () => {
  const calls = visit("/organizations", {
    "POST organizations": () => ({ status: 201, body: acme }),
  });
  await user.click(await screen.findByRole("button", { name: "Add organization" }));
  await user.type(await screen.findByLabelText("Name"), "Globex");
  await user.type(screen.getByLabelText("Industry"), "Energy");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const call = await sent(calls, "POST", "organizations");
  expect(call.body).toMatchObject({ name: "Globex", industry: "Energy" });
});

test("deleting an organization says what happens to its records", async () => {
  const calls = visit("/organizations", {
    "GET organizations/1": { ...acme, contacts: [ann], deals: [rollout] },
    "DELETE organizations/1": () => ({ status: 204, body: null }),
  });
  await user.click(await screen.findByRole("button", { name: "Delete Acme" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(dialog).toHaveTextContent("1 contact");
  await user.click(within(dialog).getByRole("button", { name: "Delete" }));
  await sent(calls, "DELETE", "organizations/1");
});

test("a failed lookup before deleting shows a notice", async () => {
  visit("/organizations", {
    "GET organizations/1": () => ({ status: 500, body: null }),
  });
  await user.click(await screen.findByRole("button", { name: "Delete Acme" }));
  expect(await screen.findByText("Something went wrong. Try again.")).toBeVisible();
  expect(screen.queryByRole("alertdialog")).toBeNull();
});

test("an organization's page lists its contacts and deals", async () => {
  visit("/organizations/1", {
    "GET organizations/1": { ...acme, notes: "Key account", contacts: [ann], deals: [rollout] },
  });
  expect(await screen.findByRole("heading", { name: "Acme" })).toBeVisible();
  expect(screen.getByText("Key account")).toBeVisible();
  expect(screen.getByRole("link", { name: "Ann Lee" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Rollout" })).toBeVisible();
});

test("an organization with nothing linked says so", async () => {
  visit("/organizations/1", { "GET organizations/1": { ...acme, contacts: [], deals: [] } });
  expect(await screen.findByText("No contacts yet")).toBeVisible();
});

test("contacts can be filtered by status", async () => {
  visit("/contacts");
  expect(await screen.findByRole("link", { name: "Bo Chen" })).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Lead" }));
  expect(screen.queryByRole("link", { name: "Bo Chen" })).toBeNull();
  expect(screen.getByRole("link", { name: "Ann Lee" })).toBeVisible();
});

test("a contact can be edited and linked to an organization", async () => {
  const calls = visit("/contacts", {
    "PATCH contacts/2": () => ({ status: 200, body: {} }),
  });
  await user.click(await screen.findByRole("button", { name: "Edit Bo Chen" }));
  expect(await screen.findByLabelText("Name")).toHaveValue("Bo Chen");
  await choose("Organization", "Acme");
  await choose("Status", "Qualified");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const call = await sent(calls, "PATCH", "contacts/2");
  expect(call.body).toMatchObject({ organization_id: 1, status: "qualified" });
});

const annDetail = {
  ...ann,
  deals: [rollout],
  activities: [
    activity({ id: 5, description: "Intro call", follow_up_date: "2020-01-01" }),
    activity({
      id: 6,
      description: "Sent pricing",
      type: "email",
      deal_id: 1,
      deal_name: "Rollout",
    }),
  ],
};

test("a contact's page shows their organization, deals and timeline", async () => {
  visit("/contacts/1", { "GET contacts/1": annDetail });
  expect(await screen.findByRole("heading", { name: "Ann Lee" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Acme" })).toBeVisible();
  expect(screen.getByText("Intro call")).toBeVisible();
  expect(screen.getByText("Overdue")).toBeVisible();
  // Once in the details and once on each timeline entry
  expect(screen.getByText("Test Person")).toBeVisible();
  expect(screen.getAllByText("Added by Test Person")).toHaveLength(2);
});

test("an activity is logged on the contact", async () => {
  const calls = visit("/contacts/1", {
    "GET contacts/1": annDetail,
    "POST activities": () => ({ status: 201, body: {} }),
  });
  await user.click(await screen.findByRole("button", { name: "Log activity" }));
  await choose("Type", "Call");
  await user.type(await screen.findByLabelText("Description"), "Checked in");
  await user.type(screen.getByLabelText("Follow-up date"), "2030-02-01");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const call = await sent(calls, "POST", "activities");
  expect(call.body).toMatchObject({
    type: "call",
    description: "Checked in",
    follow_up_date: "2030-02-01",
    contact_id: 1,
  });
});

test("an activity needs a description", async () => {
  visit("/contacts/1", { "GET contacts/1": annDetail });
  await user.click(await screen.findByRole("button", { name: "Log activity" }));
  await user.click(await screen.findByRole("button", { name: "Save" }));
  expect(await screen.findByText("Enter a description")).toBeVisible();
});

test("an activity can be edited, keeping its time when untouched", async () => {
  const calls = visit("/contacts/1", {
    "GET contacts/1": annDetail,
    "PATCH activities/5": () => ({ status: 200, body: {} }),
  });
  await user.click(await screen.findByRole("button", { name: "Edit Intro call" }));
  await user.click(await screen.findByLabelText("Done"));
  await user.click(screen.getByRole("button", { name: "Save" }));
  const call = await sent(calls, "PATCH", "activities/5");
  expect(call.body).toMatchObject({ done: true });
  expect(call.body).not.toHaveProperty("occurred_at");
  expect(call.body).not.toHaveProperty("contact_id");
});

test("a follow-up can be marked done from the timeline", async () => {
  const calls = visit("/contacts/1", {
    "GET contacts/1": annDetail,
    "PATCH activities/5": () => ({ status: 200, body: {} }),
  });
  await user.click(await screen.findByRole("button", { name: "Mark done" }));
  const call = await sent(calls, "PATCH", "activities/5");
  expect(call.body).toEqual({ done: true });
});

test("an activity can be deleted, and a failure is reported", async () => {
  const calls = visit("/contacts/1", {
    "GET contacts/1": annDetail,
    "DELETE activities/6": () => ({ status: 500, body: null }),
  });
  await user.click(await screen.findByRole("button", { name: "Delete Sent pricing" }));
  const dialog = await screen.findByRole("alertdialog");
  await user.click(within(dialog).getByRole("button", { name: "Delete" }));
  await sent(calls, "DELETE", "activities/6");
  expect(await screen.findByText("Something went wrong. Try again.")).toBeVisible();
});

test("a deal can be added from the deals table", async () => {
  const calls = visit("/deals", { "POST deals": () => ({ status: 201, body: {} }) });
  await user.click(await screen.findByRole("button", { name: "Add deal" }));
  await user.type(await screen.findByLabelText("Name"), "Renewal");
  await choose("Organization", "Acme");
  await choose("Main contact", "Ann Lee (Acme)");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const call = await sent(calls, "POST", "deals");
  expect(call.body).toMatchObject({ name: "Renewal", organization_id: 1, contact_id: 1 });
});

test("a late deal stands out in the deals table", async () => {
  visit("/deals", { "GET deals": [deal({ expected_close_date: "2020-01-01" })] });
  expect(await screen.findByText("Late")).toBeVisible();
});

test("a won deal's page shows when it closed and who it is with", async () => {
  visit("/deals/1", {
    "GET deals/1": {
      ...rollout,
      contact_name: "Ann Lee",
      stage: "won",
      actual_close_date: "2026-03-04",
      activities: [],
    },
  });
  expect(await screen.findByRole("heading", { name: "Rollout" })).toBeVisible();
  expect(screen.getByText("4 Mar 2026")).toBeVisible();
  expect(screen.getByRole("link", { name: "Ann Lee" })).toBeVisible();
  expect(screen.getByText("No activity yet")).toBeVisible();
});

test("a deal can be added straight into a pipeline column", async () => {
  const calls = visit("/pipeline", { "POST deals": () => ({ status: 201, body: {} }) });
  await user.click(await screen.findByRole("button", { name: "Add deal to Proposal" }));
  await user.type(await screen.findByLabelText("Name"), "Upsell");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const call = await sent(calls, "POST", "deals");
  expect(call.body).toMatchObject({ name: "Upsell", stage: "proposal", probability: 50 });
});

test("a pipeline card opens its deal", async () => {
  visit("/pipeline", { "GET deals/1": { ...rollout, activities: [] } });
  const column = await screen.findByRole("region", { name: "New column" });
  expect(within(column).getByText("1 deal")).toBeVisible();
  await user.click(within(column).getByRole("button", { name: "Rollout" }));
  expect(await screen.findByRole("heading", { name: "Rollout" })).toBeVisible();
});

test("late and undated pipeline cards say so", async () => {
  visit("/pipeline", {
    "GET deals": [
      deal({ id: 1, name: "Overrun", expected_close_date: "2020-01-01" }),
      deal({ id: 2, name: "Someday", position: 1 }),
    ],
  });
  const late = await screen.findByRole("listitem", { name: "Overrun" });
  expect(within(late).getByText("Late")).toBeVisible();
  expect(
    within(screen.getByRole("listitem", { name: "Someday" })).getByText("No close date"),
  ).toBeVisible();
});

test("a contact can be added without an organization", async () => {
  const calls = visit("/contacts", { "POST contacts": () => ({ status: 201, body: {} }) });
  await user.click(await screen.findByRole("button", { name: "Add contact" }));
  await user.type(await screen.findByLabelText("Name"), "Cy Diaz");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const call = await sent(calls, "POST", "contacts");
  expect(call.body).toMatchObject({ name: "Cy Diaz", organization_id: null, status: "lead" });
});
