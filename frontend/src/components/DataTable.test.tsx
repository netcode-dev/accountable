import { createColumnHelper } from "@tanstack/react-table";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { mockApi, renderApp } from "../test/utils";
import Contacts from "../pages/Contacts";
import DataTable from "./DataTable";

const user = userEvent.setup({ delay: null });

interface Row {
  name: string;
  amount: number;
  date: string;
}

const column = createColumnHelper<Row>();
const columns = [
  column.accessor("name", { header: "Name", sortingFn: "text" }),
  column.accessor("amount", { header: "Amount", sortingFn: "basic", enableGlobalFilter: false }),
  column.accessor("date", { header: "Date", sortingFn: "alphanumeric" }),
];

const rows: Row[] = [
  { name: "beta", amount: 5, date: "2026-02-01" },
  { name: "Alpha", amount: 100, date: "2026-10-01" },
  { name: "Gamma", amount: 20, date: "" },
];

const table = (data: Row[]) =>
  renderApp(
    <DataTable
      data={data}
      columns={columns}
      label="things"
      rowName={(r) => r.name}
      emptyText="No things yet"
      onEdit={() => {}}
      onDelete={() => {}}
    />,
  );

const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);

test("search narrows the rows and explains an empty result", async () => {
  table(rows);
  const search = screen.getByRole("searchbox");
  await user.type(search, "alp");
  expect(names()).toEqual(["Alpha"]);
  await user.type(search, "zzz");
  expect(screen.getByText("Nothing matches your search")).toBeVisible();
});

test("headings sort by text, number and date", async () => {
  table(rows);
  await user.click(screen.getByRole("button", { name: "Name" }));
  expect(names()).toEqual(["Alpha", "beta", "Gamma"]);
  await user.click(screen.getByRole("button", { name: "Name" }));
  expect(names()).toEqual(["Gamma", "beta", "Alpha"]);
  // Numbers and dates start with the first click of their own heading
  await user.click(screen.getByRole("button", { name: "Amount" }));
  expect(["beta,Gamma,Alpha", "Alpha,Gamma,beta"]).toContain(names().join());
  await user.click(screen.getByRole("button", { name: "Date" }));
  expect(names()).toEqual(["Gamma", "beta", "Alpha"]);
});

test("an empty list says so", () => {
  table([]);
  expect(screen.getByText("No things yet")).toBeVisible();
});

test("500 rows show without pages", () => {
  table(Array.from({ length: 500 }, (_, i) => ({ name: `Row ${i}`, amount: i, date: "" })));
  expect(screen.getAllByRole("row")).toHaveLength(501);
});

test("contacts filter by status", async () => {
  const contact = (id: number, name: string, status: string) => ({
    id,
    name,
    status,
    organization_name: null,
    job_title: "",
    email: "",
    phone: "",
  });
  mockApi({ "GET contacts": [contact(1, "Ann", "lead"), contact(2, "Bob", "customer")] });
  renderApp(<Contacts />);
  await screen.findByText("Ann");
  const filter = screen.getByRole("group", { name: "Status" });
  await user.click(within(filter).getByRole("button", { name: "Customer" }));
  expect(names()).toEqual(["Bob"]);
  await user.click(within(filter).getByRole("button", { name: "Qualified" }));
  expect(screen.getByText("No contacts with the status Qualified")).toBeVisible();
});
