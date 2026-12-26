import test from "node:test";
import assert from "node:assert/strict";
import { evaluateTrace, validatePolicy } from "../src/gate.js";

const policy = { tools: { search: { maxCalls: 2, requiredArgs: ["query"], forbiddenArgs: ["apiKey"] } } };

test("accepts a declared trace within its contract", () => {
  assert.deepEqual(evaluateTrace(policy, [{ tool: "search", args: { query: "MCP testing" } }]), {
    ok: true, checkedEvents: 1, findings: []
  });
});

test("does not miss a call limit violation", () => {
  const result = evaluateTrace(policy, [
    { tool: "search", args: { query: "one" } },
    { tool: "search", args: { query: "two" } },
    { tool: "search", args: { query: "three" } }
  ]);
  assert.equal(result.ok, false);
  assert.deepEqual(result.findings.map((finding) => finding.code), ["call_limit_exceeded"]);
});

test("flags unknown tools and unsafe or incomplete arguments", () => {
  const result = evaluateTrace(policy, [
    { tool: "delete_everything", args: {} },
    { tool: "search", args: { apiKey: "test-only" } },
    { tool: "search", args: { query: "" } }
  ]);
  assert.deepEqual(result.findings.map((finding) => finding.code), [
    "unknown_tool", "missing_required_arg", "forbidden_arg", "missing_required_arg"
  ]);
});

test("does not treat inherited Object.prototype names as declared tools", () => {
  for (const tool of ["toString", "constructor"]) {
    const result = evaluateTrace(policy, [{ tool, args: {} }]);
    assert.equal(result.ok, false);
    assert.deepEqual(result.findings.map((finding) => finding.code), ["unknown_tool"]);
    assert.equal(result.findings[0].tool, tool);
  }
});

test("rejects malformed policies before evaluating a trace", () => {
  assert.throws(() => validatePolicy({ tools: { search: { maxCalls: -1 } } }), /non-negative integer/);
  assert.throws(() => validatePolicy({ tools: { search: { forbiddenArgs: [7] } } }), /array of strings/);
});
