import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RawSession } from "./helpers.js";

// Windows forbids "?" in file names; elsewhere it is the harder case for URI encoding.
const AWKWARD_FILE = process.platform === "win32" ? "my file #1.md" : "my file #1?.md";
const AWKWARD_URI = process.platform === "win32" ? "my%20file%20%231.md" : "my%20file%20%231%3F.md";

const skillMd = (name: string) => `---\nname: ${name}\ndescription: a test skill\n---\nBody.\n`;

/** A folder with the awkward cases a real one can hold. */
function awkwardFolder(): string {
  const root = mkdtempSync(join(tmpdir(), "skills-over-mcp-"));
  mkdirSync(join(root, "good", "refs"), { recursive: true });
  writeFileSync(join(root, "good", "SKILL.md"), skillMd("good"));
  writeFileSync(join(root, "good", ".DS_Store"), "junk");
  writeFileSync(join(root, "good", "refs", AWKWARD_FILE), "ref");
  mkdirSync(join(root, "Bad Name"));
  writeFileSync(join(root, "Bad Name", "SKILL.md"), skillMd("Bad Name"));
  mkdirSync(join(root, ".hidden"));
  writeFileSync(join(root, ".hidden", "SKILL.md"), skillMd("hidden"));
  return root;
}

test("folder: invalid and hidden skills are skipped; dotfiles stay out; paths are percent-encoded", async () => {
  const s = new RawSession([awkwardFolder()]);
  try {
    const list = (await s.request("skills/list")).result!;
    const skills = list.skills as { uri: string; resources: { uri: string }[] }[];
    assert.deepEqual(
      skills.map((k) => k.uri),
      ["skill://good/SKILL.md"],
    );
    const uris = skills[0]!.resources.map((r) => r.uri).sort();
    assert.deepEqual(uris, ["skill://good/SKILL.md", `skill://good/refs/${AWKWARD_URI}`]);
  } finally {
    s.close();
  }
});

test("folder: a file edited after startup is refused, not served unverified", async () => {
  const root = awkwardFolder();
  const s = new RawSession([root]);
  try {
    const first = await s.request("resources/read", { uri: "skill://good/SKILL.md" });
    assert.ok(first.result);
    writeFileSync(join(root, "good", "SKILL.md"), skillMd("good") + "edited\n");
    const second = await s.request("resources/read", { uri: "skill://good/SKILL.md" });
    assert.ok(second.error, "an edited file must not be served under the old digest");
  } finally {
    s.close();
  }
});

test("folder: nested skills are served, and a skill's sub-folder is readable as a directory", async () => {
  const root = mkdtempSync(join(tmpdir(), "skills-over-mcp-nested-"));
  mkdirSync(join(root, "acme", "billing", "refunds"), { recursive: true });
  writeFileSync(join(root, "acme", "billing", "refunds", "SKILL.md"), skillMd("refunds"));
  mkdirSync(join(root, "writer", "templates"), { recursive: true });
  writeFileSync(join(root, "writer", "SKILL.md"), skillMd("writer"));
  writeFileSync(join(root, "writer", "templates", "memo.md"), "memo");
  const s = new RawSession([root]);
  try {
    const list = (await s.request("skills/list")).result!;
    assert.deepEqual(
      (list.skills as { uri: string }[]).map((k) => k.uri),
      ["skill://acme/billing/refunds/SKILL.md", "skill://writer/SKILL.md"],
    );
    const dir = await s.request("resources/directory/read", { uri: "skill://writer/templates" });
    assert.equal(dir.result?.resultType, "complete");
    assert.deepEqual(
      (dir.result?.resources as { uri: string }[]).map((r) => r.uri),
      ["skill://writer/templates/memo.md"],
    );
  } finally {
    s.close();
  }
});
