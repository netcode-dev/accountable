import { afterEach, expect, test, vi } from "vitest";
import { mockApi } from "../test/utils";
import { api, configureApi } from "./client";

afterEach(() => configureApi({ token: async () => null, rejected: () => {} }));

test("every request carries the current token", async () => {
  const calls = mockApi({ "POST deals": () => ({ status: 201, body: {} }) });
  let token = "first";
  configureApi({ token: async () => token, rejected: () => {} });

  await api.get("deals");
  token = "renewed";
  await api.post("deals", { name: "A" });

  expect(calls.map((c) => c.headers.get("Authorization"))).toEqual([
    "Bearer first",
    "Bearer renewed",
  ]);
  expect(calls[1].headers.get("Content-Type")).toBe("application/json");
});

test("a refused token is reported", async () => {
  mockApi({ "GET deals": () => ({ status: 401, body: { detail: "Sign in to continue" } }) });
  const rejected = vi.fn();
  configureApi({ token: async () => "old", rejected });

  await expect(api.get("deals")).rejects.toThrow("Sign in to continue");
  expect(rejected).toHaveBeenCalledOnce();
});
