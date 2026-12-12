// Stop hook: run npm run check:quick and send failures back to the agent, at most once per turn
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");

// Already continuing because of this hook: let the agent stop so it cannot loop
if (input.stop_hook_active) process.exit(0);

const result = spawnSync("npm run check:quick", { shell: true, encoding: "utf8", cwd: input.cwd || process.cwd() });
if (result.status === 0) process.exit(0);

const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim().split("\n").slice(-80).join("\n");
console.error(`npm run check:quick failed. Fix these problems:\n\n${output}`);
process.exit(2);
