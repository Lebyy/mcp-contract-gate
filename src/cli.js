import { readFile } from "node:fs/promises";
import { evaluateTrace } from "./gate.js";

function option(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}
const policyPath = option("--policy");
const tracePath = option("--trace");
if (!policyPath || !tracePath) {
  console.error("Usage: node src/cli.js --policy policy.json --trace trace.json");
  process.exit(2);
}
try {
  const [policyText, traceText] = await Promise.all([readFile(policyPath, "utf8"), readFile(tracePath, "utf8")]);
  const result = evaluateTrace(JSON.parse(policyText), JSON.parse(traceText));
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
} catch (error) {
  console.error(JSON.stringify({ ok: false, error: error.message }, null, 2));
  process.exitCode = 2;
}
