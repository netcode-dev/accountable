import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { vi } from "vitest";
import { createQueryClient } from "../api/hooks";
import type { Activity, Contact, Deal, Me, Organization } from "../api/types";
import { NoticeProvider } from "../components/Notices";
import { SessionContext, type Session } from "../components/session";
import type { Auth } from "../lib/auth";

export const me: Me = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Test Person",
  email: "test@example.com",
  time_zone: "UTC",
};

// A sign-in the test drives by hand
export function fakeAuth(userId: string | null = me.id) {
  let listener: (next: string | null) => void = () => {};
  const become = (next: string | null) => listener((userId = next));
  const auth: Auth = {
    subscribe: (next) => {
      listener = next;
      next(userId);
      return () => {};
    },
    token: async () => (userId ? "test-token" : null),
    signIn: vi.fn(async () => become(me.id)),
    signOut: vi.fn(async () => become(null)),
  };
  return { auth, become };
}

export function renderApp(
  ui: ReactElement,
  client: QueryClient = createQueryClient(),
  path = "/",
  session: Session = { me, signOut: () => {} },
) {
  return render(
    <QueryClientProvider client={client}>
      <NoticeProvider>
        <SessionContext value={session}>
          <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
        </SessionContext>
      </NoticeProvider>
    </QueryClientProvider>,
  );
}

type Reply = unknown | ((body: unknown) => { status: number; body: unknown });

// Stand in for the API: replies are keyed by "METHOD path"
export function mockApi(replies: Record<string, Reply>) {
  const calls: { method: string; path: string; body: unknown; headers: Headers }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const path = url.replace("/api/", "");
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path, body, headers: new Headers(init.headers) });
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
  added_by: "Test Person",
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
  added_by: "Test Person",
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
  added_by: "Test Person",
  name: "Acme",
  website: "https://acme.example",
  industry: "Retail",
  notes: "",
  ...changes,
});

export const contact = (changes: Partial<Contact> = {}): Contact => ({
  id: 1,
  created_at: "2026-01-01T09:00:00",
  added_by: "Test Person",
  name: "Ann Lee",
  email: "ann@acme.example",
  phone: "555-0101",
  job_title: "Buyer",
  organization_id: 1,
  organization_name: "Acme",
  status: "lead",
  ...changes,
});
