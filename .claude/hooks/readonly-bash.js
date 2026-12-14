// PreToolUse hook for the reviewer subagent: allow only Bash commands that read
import { readFileSync } from "node:fs";

const PROGRAMS = ["cat", "cd", "grep", "head", "ls", "tail", "wc"];
const GIT_READS = ["diff", "log", "ls-files", "merge-base", "show", "status"];
const BRANCH_FLAGS = ["--list", "--show-current", "-a", "-r", "-v", "-vv"];
// Git options that write a file or run another program
const GIT_UNSAFE = ["--output", "--ext-diff"];

function block(reason) {
  console.error(`Blocked: ${reason}. The reviewer may only run commands that read.`);
  process.exit(2);
}

// Split a command line into commands, each a list of words
function parse(line) {
  const commands = [[]];
  let word = null;
  let quote = null;
  const add = (text) => (word = (word ?? "") + text);
  const endWord = () => {
    if (word !== null) commands.at(-1).push(word);
    word = null;
  };

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const rest = line.slice(i);
    const substitution = char === "`" || rest.startsWith("$(") || rest.startsWith("${");

    if (quote) {
      if (char === quote) quote = null;
      else if (quote === '"' && substitution) block("command substitution");
      else if (quote === '"' && char === "\\") add(char + (line[++i] ?? ""));
      else add(char);
      continue;
    }

    // Discarding or merging error output writes nothing
    const discard = word === null && rest.match(/^(2>&1|2?>\s*\/dev\/null)(?=[\s;|&]|$)/);
    const separator = rest.match(/^(&&|\|\||\||;|\r?\n)/);

    if (discard) i += discard[0].length - 1;
    else if (separator) {
      endWord();
      commands.push([]);
      i += separator[0].length - 1;
    } else if (char === "'" || char === '"') {
      quote = char;
      add("");
    } else if (char === "\\") {
      const next = line[++i] ?? "";
      if (next !== "\n") add(next);
    } else if ("<>&(){}$`".includes(char)) block(`"${char}" outside quotes`);
    else if (/\s/.test(char)) endWord();
    else add(char);
  }

  if (quote) block("unclosed quote");
  endWord();
  return commands.filter((words) => words.length > 0);
}

// Match a long option, including the shortened forms git accepts
function isUnsafe(arg) {
  const name = arg.split("=")[0];
  return name.length > 3 && GIT_UNSAFE.some((option) => option.startsWith(name));
}

function checkGit([subcommand, ...args]) {
  if (subcommand === "branch") {
    const listing = args.includes("--list");
    const allowed = (arg) => BRANCH_FLAGS.includes(arg) || (listing && !arg.startsWith("-"));
    if (!args.every(allowed)) block("git branch may only list branches");
  } else if (!GIT_READS.includes(subcommand)) block(`git ${subcommand ?? ""}`);
  else if (args.some(isUnsafe)) block("a git option that writes or runs a program");
}

const input = readFileSync(0, "utf8");
let command;
try {
  command = JSON.parse(input).tool_input.command;
} catch {
  block("unreadable hook input");
}
if (typeof command !== "string") block("no command");

for (const [program, ...args] of parse(command)) {
  if (program === "git") checkGit(args);
  else if (!PROGRAMS.includes(program)) block(program);
}
