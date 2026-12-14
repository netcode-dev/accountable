import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import AddedBy from "./AddedBy";

test("names who added the record", () => {
  render(<AddedBy name="Test Person" />);
  expect(screen.getByText("Added by Test Person")).toBeVisible();
});

test("a record nobody added is sample data", () => {
  render(<AddedBy name={null} />);
  expect(screen.getByText("Sample data")).toBeVisible();
});
