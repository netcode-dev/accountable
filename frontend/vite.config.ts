import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Ports are overridable so tests run beside a working app
const apiPort = process.env.API_PORT ?? "8000";
const webPort = Number(process.env.WEB_PORT ?? 5173);

export default defineConfig({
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
});
