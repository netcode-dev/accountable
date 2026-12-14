import { createClient, isAuthRetryableFetchError } from "@supabase/supabase-js";

// Sign-in as the app sees it
export interface Auth {
  // Reports who is signed in, now and on every change
  subscribe: (listener: (userId: string | null) => void) => () => void;
  token: () => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export class SignInError extends Error {
  constructor(
    message: string,
    public unreachable = false,
  ) {
    super(message);
  }
}

const notSetUp: Auth = {
  subscribe: (listener) => {
    listener(null);
    return () => {};
  },
  token: async () => null,
  signIn: async () => {
    throw new SignInError("Sign-in is not set up", true);
  },
  signOut: async () => {},
};

function signInError(error: Error & { code?: string }) {
  if (isAuthRetryableFetchError(error)) {
    return new SignInError(
      "The sign-in service can't be reached. Check your connection and try again.",
      true,
    );
  }
  if (error.code === "invalid_credentials")
    return new SignInError("Email or password is incorrect");
  return new SignInError("Sign-in failed. Try again.");
}

export function createSupabaseAuth(url: string, key: string): Auth {
  if (!url || !key) return notSetUp;
  const { auth } = createClient(url, key);
  return {
    subscribe: (listener) => {
      const { data } = auth.onAuthStateChange((_, session) => listener(session?.user.id ?? null));
      return () => data.subscription.unsubscribe();
    },
    token: async () => (await auth.getSession()).data.session?.access_token ?? null,
    signIn: async (email, password) => {
      const { error } = await auth.signInWithPassword({ email, password });
      if (error) throw signInError(error);
    },
    // This browser only, which works without a connection
    signOut: async () => {
      await auth.signOut({ scope: "local" });
    },
  };
}
