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

// Fingerprint the working tree, leaving out Markdown files and including untracked contents
const untracked = git(["ls-files", "--others", "--exclude-standard", "--", ".", ...notMarkdown]).split("\n").filter(Boolean);
const hash = createHash("sha256").update(git(["rev-parse", "HEAD"])).update(git(["diff", "HEAD", "--", ".", ...notMarkdown]));
for (const file of untracked) {
  hash.update(file).update(existsSync(join(cwd, file)) ? readFileSync(join(cwd, file)) : "");
}
const fingerprint = hash.digest("hex");

// Skip when nothing but Markdown changed since the last passing run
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
