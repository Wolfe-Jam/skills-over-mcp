#!/usr/bin/env node
import { statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { NAME, VERSION, createServer, loadFolder } from "./server.js";

/** `dist/` at runtime, `src/` under tsx: both are one up from this file. */
const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

const USAGE = `${NAME}: serve a folder of Agent Skills over MCP (the Skills extension)

Usage:
  ${NAME} <folder>       serve every skill under <folder> (sub-folders, each with a SKILL.md)
  ${NAME} --examples     serve the bundled example skills
  ${NAME} --help | --version
  ${NAME} -- <folder>    a folder whose name starts with "-"

<folder> can also be set with SKILLS_OVER_MCP_ROOT. Speaks MCP over stdio:
2026-07-28 (server/discover) and 2025-era (initialize).`;

function fail(message: string, code: number): never {
  console.error(`${NAME}: ${message}`);
  process.exit(code);
}

const argv = process.argv.slice(2);
// "--" ends the options: everything after it is a folder, even one starting with "-".
const dd = argv.indexOf("--");
const args = dd === -1 ? argv : argv.slice(0, dd);
const afterDashes = dd === -1 ? [] : argv.slice(dd + 1);
if (args.includes("--help") || args.includes("-h")) {
  console.log(USAGE);
  process.exit(0);
}
if (args.includes("--version") || args.includes("-V")) {
  console.log(VERSION);
  process.exit(0);
}
const unknown = args.find((a) => a.startsWith("-") && a !== "--examples");
if (unknown) fail(`unknown option ${unknown}\n\n${USAGE}`, 2);
const positional = [...args.filter((a) => !a.startsWith("-")), ...afterDashes];
if (positional.length > 1) fail(`expected one folder, got ${positional.length}\n\n${USAGE}`, 2);
if (positional.some((a) => !a.trim())) fail(`no folder given\n\n${USAGE}`, 2);
if (args.includes("--examples") && positional.length > 0) {
  fail(`pass a folder or --examples, not both\n\n${USAGE}`, 2);
}

// An empty or blank value (an unset variable in a host config) counts as no folder,
// never as the current directory. A folder argument, even a blank one, wins over the
// environment variable; real names are used as given, untrimmed.
const envRoot = process.env.SKILLS_OVER_MCP_ROOT;
const given =
  positional.length > 0 ? positional[0]! : envRoot !== undefined && envRoot.trim() ? envRoot : "";
if (!args.includes("--examples") && !given.trim()) fail(`no folder given\n\n${USAGE}`, 2);
const root = args.includes("--examples") ? join(packageRoot, "examples/skills") : resolve(given);

let isFolder = false;
try {
  isFolder = statSync(root).isDirectory();
} catch {
  // reported below
}
if (!isFolder) fail(`not a folder: ${root}`, 1);

let skills;
try {
  skills = await loadFolder(root);
} catch (error) {
  fail(`could not load skills from ${root}: ${(error as Error).message}`, 1);
}
if (skills.entries.length === 0) {
  fail(
    `no skills found in ${root}: expected sub-folders that each hold a SKILL.md ` +
      `(if ${root} is itself one skill, pass its parent folder)`,
    1,
  );
}

console.error(`${NAME}: serving ${skills.entries.length} skill(s) from ${root}`);
serveStdio(() => createServer(skills));
