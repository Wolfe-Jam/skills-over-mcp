/**
 * Real end-to-end demo: spawns the built server over stdio, connects the
 * official MCP client on protocol 2026-07-28, and loads a skill the way a host
 * does. `npm run demo` (after `npm run build`): not a unit test, a live proof
 * that the wire works, digests included.
 */
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { SkillsClient } from "@modelcontextprotocol/client/ext/skills";

const client = new Client(
  { name: "skills-over-mcp-demo", version: "0" },
  { versionNegotiation: { mode: { pin: "2026-07-28" } } },
);
await client.connect(
  new StdioClientTransport({ command: process.execPath, args: ["dist/bin.js", "--examples"] }),
);

console.log("protocol era:", client.getProtocolEra());
console.log("capabilities:", JSON.stringify(client.getServerCapabilities()));

const skills = new SkillsClient(client);

// Discovery: one entry per skill, with its frontmatter and a digest-pinned
// manifest of its files. Listing reads no file.
const { skills: entries } = await skills.list();
console.log(
  `skills/list -> ${entries.length} skills:`,
  entries.map((e) => e.frontmatter.name).join(", "),
);

// The worked example: one skill's entry, in full, as skills/get returns it.
const got = await skills.get("skill://faf-context/SKILL.md");
console.log("skills/get(faf-context) ->", JSON.stringify(got, null, 2));

// Loading: read SKILL.md; the client checks size, SHA-256 digest and
// frontmatter against the entry before handing it over.
const entry = entries.find((e) => e.frontmatter.name === "faf-context")!;
const file = await skills.read(entry);
console.log(`read ${entry.uri} -> verified: ${file.verified}, ${file.text?.length ?? 0} chars`);

await client.close();
console.log("DEMO OK");
