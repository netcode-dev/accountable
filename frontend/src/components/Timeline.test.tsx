import { screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { activity, renderApp } from "../test/utils";
import Timeline from "./Timeline";

test("entries run newest first, labelled with their deal", () => {
  renderApp(
    <Timeline
      parent={{ contact_id: 1 }}
      showDeal
      activities={[
        activity({ id: 1, description: "Older" }),
        activity({
          id: 2,
          description: "Newest",
          occurred_at: "2026-03-01T09:00:00",
          contact_id: null,
          deal_id: 4,
          deal_name: "Rollout",
        }),
      ]}
    />,
  );
  const items = screen.getAllByRole("listitem");
  expect(items[0]).toHaveTextContent("Newest");
  expect(items[0]).toHaveTextContent("Rollout");
  expect(items[1]).toHaveTextContent("Older");
});

test("stage changes cannot be edited or deleted", () => {
  renderApp(
    <Timeline
      parent={{ deal_id: 1 }}
      activities={[activity({ type: "stage_change", description: "Moved from New to Won" })]}
    />,
  );
  expect(screen.queryByRole("button", { name: /^(Edit|Delete)/ })).toBeNull();
});
