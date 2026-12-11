# Skills over MCP

A community server for the MCP Skills extension ([SEP-2640](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2640)):
serve any folder of [Agent Skills](https://agentskills.io/specification) (`SKILL.md`) over MCP, with `skills/list`,
`skills/get`, and `skill://` resources carrying real SHA-256 digests.

Not affiliated with the Skills Over MCP Working Group; the spec lives at
[modelcontextprotocol/ext-skills](https://github.com/modelcontextprotocol/ext-skills).

The bundled example skills come from one project, [FAF](https://github.com/Wolfe-Jam/faf-skills). Point the server
at your own folder instead; it works with any skill.

## One skill, served

Point this at a directory and here's what a client gets back for a single skill (`skills/get`, real output):

```json
{
  "uri": "skill://faf-context/SKILL.md",
  "frontmatter": {
    "name": "faf-context",
    "description": "Get your project to 100% AI-readiness, fast...",
    "license": "MIT"
  },
  "resources": [
    {
      "uri": "skill://faf-context/SKILL.md",
      "digest": "sha256:5e68e7d871e02bf3f4e040ff6f904d447f52c818aa2325ccbc741fe3680dc1af",
      "size": 5513
    }
  ]
}
```

That digest is the real SHA-256 of the file. Run `shasum -a 256` on it yourself — it matches.

`faf-context` is one skill from FAF. Six more come with it. Swap them for yours:

```bash
npx skills-over-mcp /path/to/your/skills
```

Until the first npm release, run it from the repo:

```bash
git clone https://github.com/Wolfe-Jam/skills-over-mcp
cd skills-over-mcp
npm install && npm run build
node dist/bin.js /path/to/your/skills
```

The unscoped npm package `mcp-skills-server` is a separate project by another developer, not this one.

Each immediate subdirectory of the root is a skill: a `SKILL.md` with `name` and `description` frontmatter,
`name` matching the directory name. That's the whole requirement.

## What it implements

- **`skills/list`** — enumerates every skill this server serves: URI, verbatim frontmatter, and a complete,
  digest-pinned manifest of its files.
- **`skills/get`** — retrieves one skill's entry by its `SKILL.md` URI (including skills absent from any listing).
- **`ttlMs` + `cacheScope`** on both results (`public`, five minutes): the folder is indexed once at startup.
- **`resources/read`** — reads any file within a skill, the standard MCP way.
- **`resources/list`** — every skill file as a plain resource too, for clients that aren't skills-extension-aware.

Not yet implemented: `resources/directory/read`, nested skills. None of the seven bundled skills have
subdirectories, so neither has been exercised yet.

## Status

Early. Working, conformant with the Skills extension Beta, not yet published. `CHANGELOG.md` starts once there's a release.

## License

MIT
