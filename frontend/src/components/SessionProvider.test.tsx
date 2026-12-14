import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { api, configureApi } from "../api/client";
import { createQueryClient } from "../api/hooks";
import { setTeamTimeZone } from "../lib/format";
import { fakeAuth, me, mockApi } from "../test/utils";
import SessionProvider from "./SessionProvider";

afterEach(() => {
  configureApi({ token: async () => null, rejected: () => {} });
  setTeamTimeZone(undefined);
});

function start(userId: string | null, replies: Record<string, unknown> = { "GET me": me }) {
  const calls = mockApi(replies);
  const client = createQueryClient();
  const fake = fakeAuth(userId);
  render(
    <QueryClientProvider client={client}>
      <SessionProvider auth={fake.auth}>
        <p>The app</p>
      </SessionProvider>
    </QueryClientProvider>,
  );
  return { ...fake, client, calls };
}

const signInScreen = () => screen.findByRole("button", { name: "Sign in" });

test("signed out shows the sign-in screen and asks the API for nothing", async () => {
  const { calls } = start(null);
  expect(await signInScreen()).toBeVisible();
  expect(screen.queryByText("The app")).toBeNull();
  expect(calls).toHaveLength(0);
});

test("signed in shows the app", async () => {
  const { calls } = start(me.id);
  expect(await screen.findByText("The app")).toBeVisible();
  expect(calls[0].headers.get("Authorization")).toBe("Bearer test-token");
});

test("signing out clears the data held", async () => {
  const { client, become } = start(me.id);
  await screen.findByText("The app");
  client.setQueryData(["deals"], ["private"]);

  act(() => become(null));

  expect(await signInScreen()).toBeVisible();
  expect(client.getQueryData(["deals"])).toBeUndefined();
});

test("a token the API refuses signs out and clears the data", async () => {
  const { client, auth } = start(me.id, {
    "GET me": me,
    "GET deals": () => ({ status: 401, body: { detail: "Sign in to continue" } }),
  });
  await screen.findByText("The app");
  client.setQueryData(["contacts"], ["private"]);

  await act(() => api.get("deals").catch(() => {}));

  expect(await signInScreen()).toBeVisible();
  await waitFor(() => expect(auth.signOut).toHaveBeenCalled());
  expect(client.getQueryData(["contacts"])).toBeUndefined();
});
