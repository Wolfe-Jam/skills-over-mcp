/**
 * skills-over-mcp: serves a folder of Agent Skills (SKILL.md) over MCP with
 * the Skills extension (io.modelcontextprotocol/skills,
 * https://github.com/modelcontextprotocol/ext-skills).
 *
 * The extension itself is the official TypeScript SDK's (`loadSkills` +
 * `attach`): discovery, digests, naming rules, limits, directory reads and
 * verified file reads. This package adds the command line and a cache policy.
 * Over stdio it serves MCP 2026-07-28 (`server/discover`) and 2025-era hosts
 * (`initialize`) alike.
 */
import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/server";
import type { SkillCatalog } from "@modelcontextprotocol/server/ext/skills";
import { loadSkills } from "@modelcontextprotocol/server/ext/skills/node";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  name: string;
  version: string;
};
export const NAME = pkg.name;
export const VERSION = pkg.version;

/**
 * `ttlMs` + `cacheScope` for every cacheable result (2026-07-28). The catalog
 * is read once at startup and is the same for every caller: public, five
 * minutes (the spec's own example value). A file edited on disk after startup
 * is refused by the SDK rather than served unverified.
 */
export const CACHE_HINT = { ttlMs: 300_000, cacheScope: "public" } as const;

/** Reads every skill under `root` (a folder of skill folders, each with a SKILL.md). */
export function loadFolder(root: string): Promise<SkillCatalog> {
  return loadSkills(root, { cacheHint: CACHE_HINT });
}

/** One server instance serving `skills`; `serveStdio` calls this once per connection. */
export function createServer(skills: SkillCatalog): McpServer {
  const mcp = new McpServer(
    { name: NAME, version: VERSION },
    {
      cacheHints: {
        "resources/list": CACHE_HINT,
        "resources/templates/list": CACHE_HINT,
        "server/discover": CACHE_HINT,
      },
    },
  );
  skills.attach(mcp);
  return mcp;
}
