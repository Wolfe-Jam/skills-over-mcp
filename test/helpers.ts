import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import { join } from "node:path";

export const REPO = join(import.meta.dirname, "..");
export const EXAMPLES = join(REPO, "examples", "skills");
const BIN = ["--import", "tsx", join(REPO, "src", "bin.ts")];

/** Runs the CLI to completion (for flags and error paths). */
export function runCli(args: string[], env: Record<string, string> = {}) {
  const r = spawnSync(process.execPath, [...BIN, ...args], {
    encoding: "utf8",
    env: { ...process.env, SKILLS_OVER_MCP_ROOT: "", ...env },
    input: "",
    timeout: 30_000,
  });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

export const MODERN_META = {
  "io.modelcontextprotocol/protocolVersion": "2026-07-28",
  "io.modelcontextprotocol/clientCapabilities": {
    extensions: { "io.modelcontextprotocol/skills": {} },
  },
  "io.modelcontextprotocol/clientInfo": { name: "test", version: "0" },
};

type Msg = {
  id?: number;
  result?: Record<string, unknown>;
  error?: { code: number; message: string };
};

/** Speaks raw JSON-RPC to the CLI over stdio, so tests see the exact wire. */
export class RawSession {
  #child: ChildProcessWithoutNullStreams;
  #next = 0;
  #waiting = new Map<number, (m: Msg) => void>();

  constructor(args: string[]) {
    this.#child = spawn(process.execPath, [...BIN, ...args], {
      env: { ...process.env, SKILLS_OVER_MCP_ROOT: "" },
    });
    this.#child.stderr.resume();
    createInterface({ input: this.#child.stdout }).on("line", (line) => {
      const m = JSON.parse(line) as Msg;
      if (m.id !== undefined) this.#waiting.get(m.id)?.(m);
    });
  }

  /** A 2026-07-28 request: every request carries the protocol metadata. */
  request(method: string, params: Record<string, unknown> = {}): Promise<Msg> {
    const id = ++this.#next;
    const p = new Promise<Msg>((ok) => this.#waiting.set(id, ok));
    const body = { jsonrpc: "2.0", id, method, params: { ...params, _meta: MODERN_META } };
    this.#child.stdin.write(JSON.stringify(body) + "\n");
    return p;
  }

  close() {
    this.#child.kill();
  }
}
