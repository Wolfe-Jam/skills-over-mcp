#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSkillIndex, createServer } from "./server.js";

const here = dirname(fileURLToPath(import.meta.url));
/** `dist/` at runtime, `src/` under tsx — both are one up from this file. */
const packageRoot = join(here, "..");

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  console.error(
    "skills-over-mcp — serves a folder of Agent Skills (SKILL.md) over MCP (SEP-2640)\n\n" +
      "Usage: skills-over-mcp [folder] [--help] [--version]\n\n" +
      "folder: a directory whose immediate subdirectories are skills. If omitted,\n" +
      "        SKILLS_OVER_MCP_ROOT is used, then this package's bundled examples/skills/\n" +
      "        (real content from Wolfe-Jam/faf-skills, not a synthetic demo).",
  );
  process.exit(0);
}
if (args.includes("--version") || args.includes("-V")) {
  const { VERSION } = await import("./constants.js");
  console.error(VERSION);
  process.exit(0);
}

const folder = args.find((a) => !a.startsWith("-"));
const root = folder
  ? resolve(folder)
  : (process.env.SKILLS_OVER_MCP_ROOT ?? join(packageRoot, "examples/skills"));

const index = await buildSkillIndex(root);
const server = createServer(index);
const transport = new StdioServerTransport();
console.error(`skills-over-mcp: serving ${index.entries.length} skill(s) from ${root}`);
await server.connect(transport);
