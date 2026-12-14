import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLocation } from "react-router";
import { expect, test } from "vitest";
import { mockApi, renderApp } from "../test/utils";
import Search from "./Search";

const user = userEvent.setup({ delay: null });

const found = {
  organizations: [{ id: 1, name: "Acme" }],
  contacts: [{ id: 2, name: "Ann Acre" }],
  deals: [{ id: 3, name: "Acme rollout" }],
};
const nothing = { organizations: [], contacts: [], deals: [] };

function Where() {
  return <p data-testid="path">{useLocation().pathname}</p>;
}

function start() {
  mockApi({ "GET search?q=ac": found, "GET search?q=zz": nothing });
  renderApp(
    <>
      <Search />
      <Where />
    </>,
  );
  return screen.getByRole("combobox", { name: "Search" });
}

const path = () => screen.getByTestId("path").textContent;
const option = (name: string) => screen.findByRole("option", { name });

test("results are grouped by kind", async () => {
  await user.type(start(), "ac");
  const deals = await screen.findByRole("group", { name: "Deals" });
  expect(within(deals).getByRole("option", { name: "Acme rollout" })).toBeVisible();
  expect(screen.getAllByRole("group")).toHaveLength(3);
});

test("says when nothing matches", async () => {
  await user.type(start(), "zz");
  expect(await screen.findByText("No matches")).toBeVisible();
});

test("the arrows and Enter open a result and clear the box", async () => {
  const box = start();
  await user.type(box, "ac");
  await option("Acme");
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(await option("Ann Acre")).toHaveAttribute("aria-selected", "true");
  await user.keyboard("{Enter}");
  expect(path()).toBe("/contacts/2");
  expect(box).toHaveValue("");
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("the up arrow starts from the last result", async () => {
  await user.type(start(), "ac");
  await option("Acme");
  await user.keyboard("{ArrowUp}{Enter}");
  expect(path()).toBe("/deals/3");
});

test("Escape closes the results, and typing brings them back", async () => {
  const box = start();
  await user.type(box, "ac");
  await option("Acme");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(box).toHaveAttribute("aria-expanded", "false");
  await user.keyboard("{ArrowDown}");
  expect(await option("Acme")).toBeVisible();
});

test("a click opens a result", async () => {
  const box = start();
  await user.type(box, "ac");
  await user.click(await option("Acme"));
  expect(path()).toBe("/organizations/1");
  await waitFor(() => expect(box).toHaveValue(""));
});
