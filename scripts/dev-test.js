// Start the app on freshly seeded SQLite data, signing in against the stand-in
import { spawn, spawnSync } from "node:child_process";
import { PERSON, startStub } from "./auth-stub.js";

const AUTH_PORT = 8101;

// Every setting is given here, so nothing comes from .env or reaches Supabase
const env = {
  ...process.env,
  ACCOUNTABLE_ENV_FILE: "none",
  ACCOUNTABLE_DB: "data/dev-test.db",
  DATABASE_URL: "",
  SUPABASE_URL: `http://127.0.0.1:${AUTH_PORT}`,
  SUPABASE_PUBLISHABLE_KEY: "stand-in-publishable-key",
  TIME_ZONE: Intl.DateTimeFormat().resolvedOptions().timeZone,
  API_PORT: "8100",
  WEB_PORT: "5273",
};

const run = (command) => ({ command, options: { env, shell: true, stdio: "inherit" } });

const seed = run("npm run seed");
if (spawnSync(seed.command, seed.options).status !== 0) process.exit(1);

startStub(AUTH_PORT);
// Vite allows a second server so this runs beside npm run dev
for (const { command, options } of [run("npm run dev:api"), run("npm run dev -w frontend -- --bypass-lock")]) {
  spawn(command, options).on("exit", (code) => process.exit(code ?? 1));
}
console.log(`\nOpen http://localhost:${env.WEB_PORT} and sign in as ${PERSON.email} / ${PERSON.password}\n`);
