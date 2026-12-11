import { screen } from "@testing-library/react";
import { expect, test } from "vitest";
import DeleteRecord from "../components/DeleteRecord";
import { activity, deal, mockApi, renderApp } from "../test/utils";

const ask = async (resource: "organizations" | "contacts" | "deals", detail: object) => {
  mockApi({ [`GET ${resource}/1`]: detail });
  renderApp(
    <DeleteRecord resource={resource} record={{ id: 1, name: "Acme" }} onClose={() => {}} />,
  );
  return screen.findByRole("alertdialog");
};

test("deleting an organization states what is kept", async () => {
  const dialog = await ask("organizations", { contacts: [{}, {}], deals: [deal()] });
  expect(dialog).toHaveTextContent("2 contacts and 1 deal will be kept, without an organization.");
});

test("deleting a contact counts only its own activities", async () => {
  const dialog = await ask("contacts", {
    id: 1,
    deals: [deal()],
    activities: [activity(), activity({ id: 2, contact_id: null, deal_id: 5 })],
  });
  expect(dialog).toHaveTextContent(
    "1 deal will be kept, without a main contact. 1 activity will be deleted with it.",
  );
});

test("deleting a deal states how many activities go with it", async () => {
  const dialog = await ask("deals", { id: 1, activities: [] });
  expect(dialog).toHaveTextContent("0 activities will be deleted with it.");
});
