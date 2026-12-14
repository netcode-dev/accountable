// Install the Python packages and, on a working copy, the git hooks
import { execSync } from "node:child_process";

const run = (command) => execSync(command, { stdio: "inherit" });

run("uv sync");
// CI and Render only build, so they need no commit hook
if (!process.env.CI && !process.env.RENDER) run("lefthook install");
