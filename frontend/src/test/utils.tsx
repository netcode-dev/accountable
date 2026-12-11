import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { vi } from "vitest";
import { createQueryClient } from "../api/hooks";
import type { Activity, Contact, Deal, Organization } from "../api/types";
import { NoticeProvider } from "../components/Notices";

export function renderApp(ui: ReactElement, client: QueryClient = createQueryClient(), path = "/") {
  return render(
    <QueryClientProvider client={client}>
      <NoticeProvider>
        <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
      </NoticeProvider>
    </QueryClientProvider>,
  );
}

type Reply = unknown | ((body: unknown) => { status: number; body: unknown });

// Stand in for the API: replies are keyed by "METHOD path"
export function mockApi(replies: Record<string, Reply>) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const path = url.replace("/api/", "");
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path, body });
    const reply = replies[`${method} ${path}`];
    const { status, body: data } =
      typeof reply === "function" ? reply(body) : { status: 200, body: reply ?? [] };
    return new Response(JSON.stringify(data), { status });
  });
  return calls;
}

export const deal = (changes: Partial<Deal> = {}): Deal => ({
  id: 1,
  created_at: "2026-01-01T09:00:00",
  name: "Rollout",
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: "new",
  value_cents: 100_000,
  probability: 10,
  expected_close_date: null,
  actual_close_date: null,
  position: 0,
  ...changes,
});

export const activity = (changes: Partial<Activity> = {}): Activity => ({
  id: 1,
  created_at: "2026-01-01T09:00:00",
  type: "call",
  contact_id: 1,
  contact_name: "Ann",
  deal_id: null,
  deal_name: null,
  organization_name: null,
  description: "Called",
  occurred_at: "2026-01-01T09:00:00",
  follow_up_date: null,
  done: false,
  ...changes,
});

export const organization = (changes: Partial<Organization> = {}): Organization => ({
  id: 1,
  created_at: "2026-01-01T09:00:00",
  name: "Acme",
  website: "https://acme.example",
  industry: "Retail",
  notes: "",
  ...changes,
});

export const contact = (changes: Partial<Contact> = {}): Contact => ({
  id: 1,
  created_at: "2026-01-01T09:00:00",
  name: "Ann Lee",
  email: "ann@acme.example",
  phone: "555-0101",
  job_title: "Buyer",
  organization_id: 1,
  organization_name: "Acme",
  status: "lead",
  ...changes,
});
