import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { defineConfig } from "vitest/config";

// Ports are overridable so tests run beside a working app
const apiPort = process.env.API_PORT ?? "8000";
const webPort = Number(process.env.WEB_PORT ?? 5173);

// The root .env, unless turned off, as every test run does
function envFile(mode: string) {
  const path =
    process.env.ACCOUNTABLE_ENV_FILE || fileURLToPath(new URL("../.env", import.meta.url));
  if (mode === "test" || path === "none" || !existsSync(path)) return {};
  return parseEnv(readFileSync(path, "utf8"));
}

export default defineConfig(({ mode }) => {
  const file = envFile(mode);
  // The browser gets these two settings and no others
  const setting = (name: string) => JSON.stringify(process.env[name] || file[name] || "");
  return {
    define: {
      __SUPABASE_URL__: setting("SUPABASE_URL"),
      __SUPABASE_PUBLISHABLE_KEY__: setting("SUPABASE_PUBLISHABLE_KEY"),
    },
    plugins: [react(), tailwindcss()],
    server: {
      host: "127.0.0.1",
      port: webPort,
      strictPort: true,
      proxy: { "/api": `http://127.0.0.1:${apiPort}` },
    },
    test: {
      environment: "jsdom",
      setupFiles: "./src/test/setup.ts",
      // The contrast test reads the theme as text, which Vitest otherwise empties
      css: { include: /theme\.css/ },
      coverage: {
        provider: "v8",
        include: ["src/**"],
        exclude: ["src/test/**"],
        thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
      },
    },
  };
});
