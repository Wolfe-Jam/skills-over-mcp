import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { SkillsClient } from "@modelcontextprotocol/client/ext/skills";
import { EXAMPLES, RawSession, REPO } from "./helpers.js";

const SKILLS_ID = "io.modelcontextprotocol/skills";
const BUNDLED = [
  "faf-context",
  "faf-expert",
  "faf-go",
  "faf-wizard",
  "repo-maintainer",
  "wjttc-builder",
  "wjttc-tester",
];

test("2026-07-28: server/discover declares the skills extension and resources", async () => {
  const s = new RawSession([EXAMPLES]);
  try {
    const { result } = await s.request("server/discover");
    assert.ok(result);
    assert.ok((result.supportedVersions as string[]).includes("2026-07-28"));
    const caps = result.capabilities as Record<string, Record<string, unknown>>;
    assert.ok(caps.resources);
    assert.deepEqual(caps.extensions[SKILLS_ID], { directoryRead: true });
  } finally {
    s.close();
  }
});

test("2026-07-28: every cacheable result carries resultType, ttlMs 300000 and cacheScope public", async () => {
  const s = new RawSession([EXAMPLES]);
  try {
    const list = (await s.request("skills/list")).result!;
    const uri = (list.skills as { uri: string }[])[0]!.uri;
    const results = {
      "skills/list": list,
      "skills/get": (await s.request("skills/get", { uri })).result!,
      "resources/read": (await s.request("resources/read", { uri })).result!,
      "resources/list": (await s.request("resources/list")).result!,
    };
    for (const [method, r] of Object.entries(results)) {
      assert.equal(r.resultType, "complete", method);
      assert.equal(r.ttlMs, 300_000, method);
      assert.equal(r.cacheScope, "public", method);
    }
  } finally {
    s.close();
  }
});

test("2026-07-28: an unknown skill uri is -32602", async () => {
  const s = new RawSession([EXAMPLES]);
  try {
    const { error } = await s.request("skills/get", { uri: "skill://nope/SKILL.md" });
    assert.equal(error?.code, -32602);
  } finally {
    s.close();
  }
});

for (const era of ["modern", "legacy"] as const) {
  test(`${era} era: a real client lists the bundled skills and reads one with a verified digest`, async () => {
    const client = new Client(
      { name: "test", version: "0" },
      era === "modern" ? { versionNegotiation: { mode: { pin: "2026-07-28" } } } : {},
    );
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["--import", "tsx", join(REPO, "src", "bin.ts"), EXAMPLES],
        stderr: "ignore",
      }),
    );
    try {
      assert.equal(client.getProtocolEra(), era);
      const skills = new SkillsClient(client);
      const { skills: entries } = await skills.list();
      assert.deepEqual(entries.map((e) => e.frontmatter.name).sort(), BUNDLED);
      const ctx = entries.find((e) => e.frontmatter.name === "faf-context")!;
      const file = await skills.read(ctx);
      assert.equal(file.verified, true);
      assert.match(file.text ?? "", /faf-context/);
    } finally {
      await client.close();
    }
  });
}

test("auto-indexers: `npm start` serves the bundled skills with no arguments", async () => {
  // Directories such as Glama build the repo and run `npm start` bare; a usage error lists the server broken.
  const pkg = JSON.parse(readFileSync(join(REPO, "package.json"), "utf8")) as {
    scripts: { start: string };
  };
  const [node, bin, ...args] = pkg.scripts.start.split(" ");
  assert.equal(`${node} ${bin}`, "node dist/bin.js");
  const s = new RawSession(args);
  try {
    const { result } = await s.request("skills/list");
    assert.ok(result);
    const uris = (result.skills as { uri: string }[]).map((k) => k.uri).sort();
    assert.deepEqual(
      uris,
      BUNDLED.map((n) => `skill://${n}/SKILL.md`),
    );
  } finally {
    s.close();
  }
});
