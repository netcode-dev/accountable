import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { createSupabaseAuth, SignInError } from "../lib/auth";
import SignIn from "./SignIn";

const user = userEvent.setup({ delay: null });

async function signIn(onSignIn: (email: string, password: string) => Promise<void>) {
  render(<SignIn onSignIn={onSignIn} />);
  await user.type(screen.getByLabelText("Email"), "test@example.com");
  await user.type(screen.getByLabelText("Password"), "secret");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

// The real sign-in, against a service that replies as given
function supabase(reply: () => Promise<Response>) {
  vi.stubGlobal("fetch", reply);
  return createSupabaseAuth("http://supabase.test", "publishable-key");
}

test("sends the email and password", async () => {
  const onSignIn = vi.fn(async () => {});
  await signIn(onSignIn);
  await waitFor(() => expect(onSignIn).toHaveBeenCalledWith("test@example.com", "secret"));
  expect(screen.queryByRole("alert")).toBeNull();
});

test("both fields are needed", async () => {
  const onSignIn = vi.fn(async () => {});
  render(<SignIn onSignIn={onSignIn} />);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByText("Enter your email")).toBeVisible();
  expect(screen.getByText("Enter your password")).toBeVisible();
  expect(onSignIn).not.toHaveBeenCalled();
});

test("a wrong password is named as such", async () => {
  const body = { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" };
  const auth = supabase(async () => new Response(JSON.stringify(body), { status: 400 }));
  await signIn(auth.signIn);
  expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect");
});

test("an unreachable service shows a notice", async () => {
  const auth = supabase(async () => {
    throw new TypeError("Failed to fetch");
  });
  await signIn(auth.signIn);
  expect(await screen.findByRole("alert")).toHaveTextContent("can't be reached");
});

test("without settings nobody can sign in", async () => {
  const auth = createSupabaseAuth("", "");
  await expect(auth.signIn("a@example.com", "b")).rejects.toThrow(SignInError);
  expect(await auth.token()).toBeNull();
});
