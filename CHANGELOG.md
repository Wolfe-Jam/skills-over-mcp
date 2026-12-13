# Changelog

## Unreleased

- `npm start` serves the bundled examples (`--examples`), so a directory that builds the repo and starts it with no arguments, such as Glama, finds a working server. The `skills-over-mcp` command is unchanged: with no folder it is still a usage error.

## 0.1.1 (2026-12)

- `--` ends the options, so a folder whose name starts with `-` can be served: `skills-over-mcp -- -skills`.
- A business card (`agent.fafa`) and its README badge.
- Published from GitHub Actions through npm Trusted Publishing, with provenance.

## 0.1.0 (2026-12)

First release. Serves a folder of Agent Skills over MCP with the Skills extension, on MCP 2026-07-28
(`server/discover`) and 2025-era hosts, over stdio.

- `npx skills-over-mcp <folder>`, or `--examples` for the seven bundled skills.
- Built on the official TypeScript SDK's Skills extension: `skills/list`, `skills/get`, `resources/read`
  and `resources/directory/read`, with SHA-256 digests, nested skills and naming rules.
- Cache hints on 2026-07-28 results: `ttlMs: 300000`, `cacheScope: "public"`.
- A file edited after startup is refused, not served under its old digest; restart to pick up changes.
