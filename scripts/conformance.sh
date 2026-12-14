#!/usr/bin/env bash
# Runs the MCP conformance suite's Skills scenarios (SEP-2640) against the test-only HTTP harness.
# The suite tests servers by URL; the shipped CLI stays stdio-only.
set -uo pipefail
SUITE="@modelcontextprotocol/conformance@0.2.0-alpha.12"
FIXTURE="test/fixtures/conformance"
node --import tsx test/conformance-http.ts "$FIXTURE" 8001 &
HARNESS=$!
trap 'kill $HARNESS 2>/dev/null' EXIT
for _ in $(seq 1 30); do curl -s -o /dev/null http://127.0.0.1:8001/mcp && break; sleep 1; done
status=0
for s in enumeration manifest directory; do
  npx -y "$SUITE" server --url http://127.0.0.1:8001/mcp --scenario "sep-2640-skills-$s" || status=1
done
exit $status
