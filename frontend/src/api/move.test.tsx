import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { deal, mockApi, renderApp } from "../test/utils";
import { createQueryClient, useMoveDeal } from "./hooks";
import type { Deal } from "./types";

function Mover() {
  const move = useMoveDeal();
  return <button onClick={() => move(1, "won", 0)}>Move</button>;
}

test("a failed move is undone and a notice shown", async () => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  mockApi({});
  globalThis.fetch = async () => {
    await held;
    return new Response(JSON.stringify({ detail: "No" }), { status: 500 });
  };
  const client = createQueryClient();
  client.setQueryData(["deals"], [deal()]);
  renderApp(<Mover />, client);
  const stage = () => client.getQueryData<Deal[]>(["deals"])![0].stage;

  await userEvent.click(screen.getByRole("button"));
  expect(stage()).toBe("won");
  release();
  await waitFor(() => expect(stage()).toBe("new"));
  expect(screen.getByRole("alert")).toHaveTextContent("The move could not be saved");
});
