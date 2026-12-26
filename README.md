# MCP Contract Gate

A tiny, local-first checker for **recorded AI tool-call traces**. It makes a CI failure visible when a trace calls an undeclared tool, exceeds a call budget, omits a required argument, or contains a forbidden argument.

It does **not** run an agent, connect to an MCP server, call a model, or prevent a live action. It is a deterministic fixture gate intended to complement runtime authorization and approval controls.

## Why this exists

Tool-call failures can poison an agent thread: [LangChain issue #42646](https://github.com/langchain-ai/langchain/issues/42646), opened 2026-12-25, documents a failed tool call leaving a checkpointed conversation unable to continue. The proposed AutoGen guardrail boundary in [issue #7405](https://github.com/microsoft/autogen/issues/7405) identifies pre-execution interception, deny/modify decisions, and audit metadata as needed capabilities. This MVP focuses on the smallest independently useful slice: a repeatable contract test over exported traces.

## Demo

Requires Node.js 20+; no dependency install is needed.

```sh
npm test
npm run demo
```

Expected demo result: JSON with `"ok": true` and exit code 0.

To make a CI gate fail, add an undeclared tool, a third `search` call, an empty required argument, or `apiKey` to `examples/trace.json`; the CLI exits 1 and prints structured findings.

## Policy shape

```json
{
  "tools": {
    "search": {
      "maxCalls": 2,
      "requiredArgs": ["query"],
      "forbiddenArgs": ["apiKey"]
    }
  }
}
```

Trace events are `{ "tool": "search", "args": { "query": "..." } }`.

## Invariants tested

1. A trace cannot pass with an undeclared tool.
2. A trace cannot pass after a declared tool exceeds its call limit.
3. A trace cannot pass when a declared required argument is absent/empty or a forbidden argument is present.
4. Invalid policy is rejected before trace evaluation.

## Scope and limitations

- This is not an MCP proxy, approval workflow, secret scanner, or sandbox.
- It has no cryptographic trace attestation, schema/type validation, timestamps, or concurrency model yet.
- `forbiddenArgs` is accepted as an array but is intentionally minimally validated in this MVP; validate it at the policy authoring boundary before using this for a security decision.
- Passing fixtures only prove those fixtures conform; they do not prove an agent is safe in production. Add real sanitized failure traces and run this in CI to validate demand and usefulness.

## License

MIT.
