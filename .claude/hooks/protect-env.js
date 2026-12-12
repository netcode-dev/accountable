// PreToolUse hook: block file edits to .env and its variants, except .env.example
import { readFileSync } from "node:fs";
import { basename } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const path = input.tool_input?.file_path ?? input.tool_input?.notebook_path ?? "";
const name = basename(path.replaceAll("\\", "/"));

if ((name === ".env" || name.startsWith(".env.")) && name !== ".env.example") {
  console.error(`Editing ${name} is blocked: it holds secrets. Ask the user to change it.`);
  process.exit(2);
}
