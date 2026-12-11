import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { deal, mockApi, renderApp } from "../../test/utils";
import DealForm from "./DealForm";
import OrganizationForm from "./OrganizationForm";

const field = (name: string) => screen.findByLabelText(name);
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

test("a name is required", async () => {
  const calls = mockApi({});
  renderApp(<OrganizationForm onClose={() => {}} />);
  await save();
  expect(await screen.findByText("Enter a name")).toBeVisible();
  expect(calls).toHaveLength(0);
});

test("choosing a stage updates the probability, and a hand edit is kept", async () => {
  const calls = mockApi({ "POST deals": () => ({ status: 201, body: {} }) });
  renderApp(<DealForm onClose={() => {}} />);
  await userEvent.type(await field("Name"), "Big one");
  await userEvent.selectOptions(await field("Stage"), "proposal");
  const probability = await field("Probability (%)");
  expect(probability).toHaveValue(50);
  await userEvent.clear(probability);
  await userEvent.type(probability, "60");
  await userEvent.type(await field("Name"), "!");
  await userEvent.clear(await field("Value (US$)"));
  await userEvent.type(await field("Value (US$)"), "1250.5");
  await save();
  await waitFor(() => expect(calls.some((c) => c.method === "POST")).toBe(true));
  expect(calls.find((c) => c.method === "POST")!.body).toMatchObject({
    stage: "proposal", probability: 60, value_cents: 125_050, actual_close_date: null,
  });
});

test("returning to the deal's own stage restores its probability", async () => {
  mockApi({});
  renderApp(<DealForm deal={deal({ probability: 33 })} onClose={() => {}} />);
  const stage = await field("Stage");
  await userEvent.selectOptions(stage, "won");
  expect(await field("Probability (%)")).toHaveValue(100);
  expect(await field("Actual close date")).not.toHaveValue("");
  await userEvent.selectOptions(stage, "new");
  expect(await field("Probability (%)")).toHaveValue(33);
});

test("a server error shows by its field", async () => {
  mockApi({
    "POST organizations": () => ({ status: 422, body: { detail: [{ loc: ["body", "name"], msg: "That name is too long" }] } }),
  });
  renderApp(<OrganizationForm onClose={() => {}} />);
  await userEvent.type(await field("Name"), "Acme");
  await save();
  expect(await screen.findByRole("alert")).toHaveTextContent("That name is too long");
});
