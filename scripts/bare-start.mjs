// Starts the built server the way auto-indexers such as Glama do (`npm start`, no arguments)
// and requires a JSON-RPC result to `initialize`. npm's own banner lines are skipped.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import console from "node:console";
import process from "node:process";
import { clearTimeout, setTimeout } from "node:timers";

const env = { ...process.env };
delete env.SKILLS_OVER_MCP_ROOT;
const child = spawn("npm start", { env, shell: true });
child.stderr.resume();

const timer = setTimeout(() => fail("no reply within 30s"), 30_000);
function fail(why) {
  console.error(`bare start: FAIL (${why})`);
  child.kill();
  process.exit(1);
}

createInterface({ input: child.stdout }).on("line", (line) => {
  if (!line.startsWith("{")) return;
  const msg = JSON.parse(line);
  if (msg.id !== 0) return;
  clearTimeout(timer);
  if (!msg.result) fail(JSON.stringify(msg.error));
  console.log(`bare start: OK (${msg.result.serverInfo.name} answered initialize)`);
  child.kill();
  process.exit(0);
});
child.on("exit", (code) => fail(`npm start exited with code ${code}`));

child.stdin.write(
  JSON.stringify({
    jsonrpc: "2.0",
    id: 0,
    method: "initialize",
    params: {
      protocolVersion: "2025-11-25",
      capabilities: {},
      clientInfo: { name: "bare-start", version: "0" },
    },
  }) + "\n",
);
