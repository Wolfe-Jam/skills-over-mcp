# Skills over MCP

A community server for the MCP Skills extension: serve any folder of
[Agent Skills](https://agentskills.io/specification) (`SKILL.md`) over MCP, with one command.

```bash
npx skills-over-mcp /path/to/your/skills
```

Not affiliated with the Skills Over MCP Working Group; the spec lives at
[modelcontextprotocol/ext-skills](https://github.com/modelcontextprotocol/ext-skills). The extension itself is the
official [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)'s; this package is the command line
around it.

## Add it to a host

Any MCP host that launches stdio servers:

```json
{
  "mcpServers": {
    "skills": {
      "command": "npx",
      "args": ["-y", "skills-over-mcp", "/path/to/your/skills"]
    }
  }
}
```

The folder holds one sub-folder per skill, each with a `SKILL.md` whose frontmatter has `name` (the same as the
folder name) and `description`. Skills can be nested to group them (`acme/billing/refunds/SKILL.md`).

## One skill, served

What a host gets back for one skill (`skills/get` on MCP 2026-07-28, real output from the bundled examples):

```json
{
  "skill": {
    "uri": "skill://faf-context/SKILL.md",
    "frontmatter": {
      "name": "faf-context",
      "description": "Runs `faf auto` to detect the stack, suggests the goal and six W's from what the repo already says and asks you to confirm each one, scores the project.faf 0–100%, and `faf sync` writes the facts into CLAUDE.md. Use when someone wants Claude to know their project from the first message: \"improve my CLAUDE.md\", \"set up project context\", \"Claude keeps forgetting my stack\". Takes a CLAUDE.md from GOOD (it exists) to BETTER (backed by a scored project.faf). The quickest path; faf-go fills the last gaps, faf-expert goes deep.",
      "license": "MIT"
    },
    "resources": [
      {
        "uri": "skill://faf-context/SKILL.md",
        "digest": "sha256:ddd7b6a494a71e901eba13a378e77be1ee3cb0ce8b11dade1f202b31394d0d30",
        "size": 7009
      }
    ]
  },
  "ttlMs": 300000,
  "cacheScope": "public",
  "resultType": "complete",
  "_meta": {
    "io.modelcontextprotocol/serverInfo": {
      "name": "skills-over-mcp",
      "version": "0.1.1"
    }
  }
}
```

That digest is the SHA-256 of the file: run `shasum -a 256` on it yourself.

To try it without a folder of your own, `npx skills-over-mcp --examples` serves seven skills from one project,
[FAF](https://github.com/Wolfe-Jam/faf-skills).

## What it serves

- **`server/discover`** (2026-07-28) and **`initialize`** (2025-era): the `io.modelcontextprotocol/skills`
  extension with `directoryRead`, and the `resources` capability. Both eras are served over stdio.
- **`skills/list`** and **`skills/get`**: each skill's URI, its frontmatter, and a digest-pinned manifest of its
  files.
- **`resources/read`**: any file of a skill. A file edited on disk after startup is refused rather than served
  under its old digest; restart to pick up changes.
- **`resources/directory/read`**: what a skill's sub-folder holds.
- **Cache hints** on 2026-07-28 results: `ttlMs: 300000`, `cacheScope: "public"`. The folder is read once, at
  startup.

A skill that breaks the [Agent Skills format](https://agentskills.io/specification) is skipped, for example: a name
that breaks the naming rules or differs from its folder name, frontmatter that is malformed or out of bounds (such as
an empty or over-long description), or a symlink or other special file inside it. Each skip is reported on stderr
with its reason; some hosts hide that output. Hidden files and folders are never served. A
skill over the spec's limits (512 files or 16 MiB) is still served, with a warning on stderr.

## Options

```text
skills-over-mcp <folder>       serve every skill under <folder>
skills-over-mcp --examples     serve the bundled example skills
skills-over-mcp --help | --version
skills-over-mcp -- <folder>    a folder whose name starts with "-"
```

`SKILLS_OVER_MCP_ROOT` can stand in for `<folder>`.

## From source

```bash
git clone https://github.com/Wolfe-Jam/skills-over-mcp
cd skills-over-mcp
npm install && npm run build
node dist/bin.js /path/to/your/skills
```

`npm test` runs the suite; `npm run demo` loads a skill with the official client and checks its digest.

The unscoped npm package `mcp-skills-server` is a separate project by another developer, not this one.

## Status

Early (0.x). Speaks the Skills extension Beta on MCP 2026-07-28.

[![Agent business card · See how it works →](https://wolfe-jam.github.io/agent-business-card/badge.svg)](https://wolfe-jam.github.io/agent-business-card/?repo=Wolfe-Jam/skills-over-mcp)

## License

MIT
