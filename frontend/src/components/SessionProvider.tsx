import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { configureApi } from "../api/client";
import { useMe } from "../api/hooks";
import type { Auth } from "../lib/auth";
import SignIn from "../pages/SignIn";
import QueryState from "./QueryState";
import { SessionContext } from "./session";

// Shows the app to a signed-in person, and the sign-in screen to anyone else
export default function SessionProvider({ auth, children }: { auth: Auth; children: ReactNode }) {
  const queryClient = useQueryClient();
  // Undefined until the saved session has been read
  const [userId, setUserId] = useState<string | null>();

  useEffect(() => {
    configureApi({ token: auth.token, rejected: () => void auth.signOut() });
    let current: string | null = null;
    return auth.subscribe((next) => {
      // One person's data is never shown to the next
      if (current && next !== current) queryClient.clear();
      current = next;
      setUserId(next);
    });
  }, [auth, queryClient]);

  if (userId === undefined) return null;
  if (userId === null) return <SignIn onSignIn={auth.signIn} />;
  return (
    <SignedIn key={userId} signOut={() => void auth.signOut()}>
      {children}
    </SignedIn>
  );
}

// Waits for the person, and the team's time zone, before showing anything dated
function SignedIn({ signOut, children }: { signOut: () => void; children: ReactNode }) {
  const me = useMe();
  return (
    <QueryState query={me}>
      {(person) => <SessionContext value={{ me: person, signOut }}>{children}</SessionContext>}
    </QueryState>
  );
}
