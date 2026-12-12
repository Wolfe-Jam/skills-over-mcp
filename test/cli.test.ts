import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EXAMPLES, REPO, runCli } from "./helpers.js";

const VERSION = (
  JSON.parse(readFileSync(join(REPO, "package.json"), "utf8")) as { version: string }
).version;

test("cli: --version prints the package version to stdout", () => {
  const r = runCli(["--version"]);
  assert.equal(r.code, 0);
  assert.equal(r.stdout.trim(), VERSION);
});

test("cli: --help prints usage to stdout", () => {
  const r = runCli(["--help"]);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /Usage:/);
});

test("cli: no folder is a usage error, not the bundled examples", () => {
  const r = runCli([]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /no folder given/);
});

test("cli: an empty SKILLS_OVER_MCP_ROOT counts as unset", () => {
  const r = runCli([], { SKILLS_OVER_MCP_ROOT: "  " });
  assert.equal(r.code, 2);
  assert.match(r.stderr, /no folder given/);
});

test("cli: an unknown option is a usage error", () => {
  const r = runCli(["--root", EXAMPLES]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /unknown option --root/);
});

test("cli: a missing folder is a one-line error", () => {
  const r = runCli([join(tmpdir(), "no-such-skills-folder")]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /not a folder/);
  assert.doesNotMatch(r.stderr, /at .*\(node:/);
});

test("cli: a folder with no skills says what it expected", () => {
  const r = runCli([mkdtempSync(join(tmpdir(), "skills-over-mcp-empty-"))]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /no skills found/);
});

test("cli: pointing at one skill folder hints at its parent", () => {
  const r = runCli([join(EXAMPLES, "faf-context")]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /pass its parent folder/);
});

test("cli: an empty folder argument is a usage error, not the current directory", () => {
  const r = runCli([""]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /no folder given/);
});

test("cli: two folders is a usage error", () => {
  const r = runCli([EXAMPLES, EXAMPLES]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /expected one folder, got 2/);
});

test("cli: a folder and --examples together is a usage error", () => {
  const r = runCli([EXAMPLES, "--examples"]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /not both/);
});

test("cli: a blank folder argument wins over SKILLS_OVER_MCP_ROOT and is still a usage error", () => {
  const r = runCli(["  "], { SKILLS_OVER_MCP_ROOT: EXAMPLES });
  assert.equal(r.code, 2);
  assert.match(r.stderr, /no folder given/);
});

test("cli: a blank folder argument with --examples says no folder given", () => {
  const r = runCli(["", "--examples"]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /no folder given/);
});

test("cli: -- ends the options, so a folder name may start with a dash", () => {
  const dashed = join(mkdtempSync(join(tmpdir(), "skills-over-mcp-dash-")), "-skills");
  mkdirSync(join(dashed, "dash"), { recursive: true });
  writeFileSync(join(dashed, "dash", "SKILL.md"), "---\nname: dash\ndescription: d\n---\n");
  const r = runCli(["--", dashed]);
  assert.match(r.stderr, /serving 1 skill\(s\)/);
});
