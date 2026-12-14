#!/usr/bin/env bash
# Runs the MCP conformance suite's Skills scenarios (SEP-2640) against the test-only HTTP harness.
# The suite tests servers by URL; the shipped CLI stays stdio-only.
set -uo pipefail
SUITE="@modelcontextprotocol/conformance@0.2.0-alpha.12"
FIXTURE="test/fixtures/conformance"
node --import tsx test/conformance-http.ts "$FIXTURE" 8001 &
HARNESS=$!
trap 'kill $HARNESS 2>/dev/null' EXIT
INIT='{"jsonrpc":"2.0","id":0,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"ready","version":"0"}}}'
ready=0
for _ in $(seq 1 30); do
  kill -0 "$HARNESS" 2>/dev/null || break
  curl -s -X POST http://127.0.0.1:8001/mcp -H 'content-type: application/json' \
    -H 'accept: application/json, text/event-stream' -d "$INIT" | grep -q '"skills-over-mcp"' && { ready=1; break; }
  sleep 1
done
[ "$ready" = 1 ] || { echo "conformance: the harness did not start (port 8001 busy?)" >&2; exit 1; }
status=0
for s in enumeration manifest directory; do
  npx -y "$SUITE" server --url http://127.0.0.1:8001/mcp --scenario "sep-2640-skills-$s" || status=1
done
exit $status
