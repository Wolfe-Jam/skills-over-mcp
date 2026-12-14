// Test-only HTTP harness for the MCP conformance suite, which tests servers by URL.
// Serves the same server over the SDK's own HTTP handler; the shipped CLI stays stdio-only.
// Usage: node --import tsx test/conformance-http.ts [folder] [port]
import { createServer as createHttpServer } from "node:http";
import { Readable } from "node:stream";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { createServer, loadFolder } from "../src/server.js";
import { EXAMPLES } from "./helpers.js";

const folder = process.argv[2] ?? EXAMPLES;
const port = Number(process.argv[3] ?? 8001);
const skills = await loadFolder(folder);
const handler = createMcpHandler(() => createServer(skills));

createHttpServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === "string") headers.set(k, v);
    else if (Array.isArray(v)) for (const x of v) headers.append(k, x);
  }
  const body = chunks.length && req.method !== "GET" ? Buffer.concat(chunks) : undefined;
  const response = await handler.fetch(
    new Request(`http://127.0.0.1:${port}${req.url}`, { method: req.method, headers, body }),
  );
  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (response.body) Readable.fromWeb(response.body as never).pipe(res);
  else res.end();
}).listen(port, "127.0.0.1", () => {
  console.error(`conformance harness: http://127.0.0.1:${port}/mcp serving ${folder}`);
});
