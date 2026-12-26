<div align="center">

<img src="assets/banner.svg" alt="MCP Contract Gate: recorded tool-call traces pass through a deterministic contract gate" width="100%" />

### 🛡️ Deterministic contract checks for recorded AI tool-call traces

A tiny, local-first CLI that turns **exported tool-call traces** into a CI signal — with no model calls, no network, and no runtime dependencies.

[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Runtime dependencies](https://img.shields.io/badge/runtime_dependencies-0-6D5DF6?style=for-the-badge)](#-what-it-checks)
[![Tests](https://img.shields.io/badge/tests-8_passing-18A999?style=for-the-badge&logo=githubactions&logoColor=white)](test/gate.test.js)
[![License](https://img.shields.io/badge/license-MIT-22C55E?style=for-the-badge)](LICENSE)
[![Status](https://img.shields.io/badge/status-MVP-FFCB6B?style=for-the-badge)](#-scope-and-limits)

[**Run the demo**](#-run-it) · [**How it works**](#-how-it-works) · [**Validation issue**](https://github.com/Lebyy/mcp-contract-gate/issues/1) · [**Found a bug?**](https://github.com/Lebyy/mcp-contract-gate/issues)

</div>

---

## ✨ Why this exists

Tool-call failures can poison an agent thread. [LangChain issue #42646](https://github.com/langchain-ai/langchain/issues/42646) documents a failed tool call leaving a checkpointed conversation unable to continue; [AutoGen issue #7405](https://github.com/microsoft/autogen/issues/7405) asks for pre-execution guardrail interception and audit metadata.

This MVP takes the smallest independently useful slice: **a repeatable contract test over exported traces**.

> Not a proxy. Not a guardrail runtime. Not a safety proof.
> A small deterministic check that belongs in CI or a fixture suite.

## 🚀 Run it

Requires **Node.js 20+**. No install step.

```sh
npm test
npm run demo
```

Expected:

```json
{
  "ok": true,
  "checkedEvents": 2,
  "findings": []
}
```

<p align="center">
  <img src="assets/demo-terminal.svg" alt="Terminal output of npm run demo: ok is true, checkedEvents is 2, findings is empty" width="880">
</p>

Recorded output from `npm run demo`.

To make the gate fail, add an undeclared tool, a third `search` call, an empty required argument, or a forbidden `apiKey` key to `examples/trace.json`.

## 🧭 What it checks

| Signal | Policy field | Finding |
|---|---|---|
| 🧩 Undeclared tool | `tools` | `unknown_tool` |
| 🧮 Call budget exceeded | `maxCalls` | `call_limit_exceeded` |
| 🔑 Required argument missing/empty | `requiredArgs` | `missing_required_arg` |
| 🚫 Forbidden argument present | `forbiddenArgs` | `forbidden_arg` |
| 🧼 Malformed event | — | `invalid_event` |

Prototype-named tools and argument keys (`toString`, `constructor`, …) are treated as real keys only when explicitly owned by the policy/trace.

## 🏗️ How it works

<div align="center">
<img src="assets/architecture.svg" alt="Architecture: trace JSON and policy JSON enter a deterministic gate, producing structured findings and exit codes" width="100%" />
</div>

`src/cli.js` reads local JSON → `src/gate.js` validates policy and evaluates events with call counters → the CLI maps the result to exit `0` (conforming), `1` (findings), or `2` (invalid input).

### Policy shape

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

## 🧪 Invariants tested

1. A trace cannot pass with an undeclared tool.
2. A trace cannot pass after a declared tool exceeds its call limit.
3. A trace cannot pass when a required argument is absent/empty or a forbidden argument is present.
4. Invalid policy is rejected before trace evaluation.
5. Malformed events are reported without hiding valid later events.
6. A non-array trace is rejected.

`npm test` runs the Node.js test runner against the evaluator. Current suite: **8 passing tests**.

## 🔍 Scope and limits

- ✅ deterministic, local, zero runtime dependencies
- ✅ JSON policy + JSON trace
- ✅ structured findings and CI-friendly exit codes
- ❌ no live MCP connection or authorization
- ❌ no tool execution, sandboxing, or model calls
- ❌ no trace signatures, schema/type system, timestamps, or concurrency model

Passing fixtures only prove those fixtures conform. Add real sanitized failure traces and run the gate in CI to test usefulness.

## 📣 Validation

We are testing the core hypothesis with real developers:

- [Open validation issue #1](https://github.com/Lebyy/mcp-contract-gate/issues/1)
- No adoption, stars, benchmark, or production-impact claims yet.

If you have a failing tool-call sequence, share a **sanitized synthetic fixture** — no secrets, tokens, or private data.

## 📄 License

MIT © Lebyy
