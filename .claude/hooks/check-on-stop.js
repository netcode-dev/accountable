// Stop hook: run npm run check:quick and send failures back to the agent, at most once per turn
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");

// Already continuing because of this hook: let the agent stop so it cannot loop
if (input.stop_hook_active) process.exit(0);

const cwd = input.cwd || process.cwd();
const git = (args) => spawnSync("git", args, { cwd, encoding: "utf8" }).stdout ?? "";
const notMarkdown = [":(exclude)*.md"];

// Fingerprint the contents of tracked and untracked files, leaving out Markdown, so a commit alone changes nothing
const files = git(["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ".", ...notMarkdown])
  .split("\0")
  .filter((file) => file && existsSync(join(cwd, file)));
const hash = createHash("sha256");
for (const file of files) {
  const content = readFileSync(join(cwd, file));
  hash.update(`${file}\0${content.length}\0`).update(content);
}
const fingerprint = hash.digest("hex");

// Skip when no file but Markdown changed since the last passing run
const stamp = join(cwd, ".claude", ".last-check-pass");
if (existsSync(stamp) && readFileSync(stamp, "utf8") === fingerprint) process.exit(0);

const result = spawnSync("npm run check:quick", { shell: true, encoding: "utf8", cwd });
if (result.status === 0) {
  writeFileSync(stamp, fingerprint);
  process.exit(0);
}

const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim().split("\n").slice(-80).join("\n");
console.error(`npm run check:quick failed. Fix these problems:\n\n${output}`);
process.exit(2);
