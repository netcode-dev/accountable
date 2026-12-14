import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/instrument-serif/400-italic.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { createQueryClient } from "./api/hooks";
import App from "./App";
import { NoticeProvider } from "./components/Notices";
import SessionProvider from "./components/SessionProvider";
import { createSupabaseAuth } from "./lib/auth";
import { followDevice } from "./lib/theme";
import "./theme.css";

const auth = createSupabaseAuth(__SUPABASE_URL__, __SUPABASE_PUBLISHABLE_KEY__);

followDevice();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={createQueryClient()}>
      <NoticeProvider>
        <BrowserRouter>
          <SessionProvider auth={auth}>
            <App />
          </SessionProvider>
        </BrowserRouter>
      </NoticeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
