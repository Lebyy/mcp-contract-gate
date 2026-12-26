/** Deterministic checks for exported tool-call traces; it never executes tools. */
function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function validatePolicy(policy) {
  if (!isPlainObject(policy) || !isPlainObject(policy.tools)) {
    throw new Error("policy must be an object with a tools object");
  }
  for (const [name, rule] of Object.entries(policy.tools)) {
    if (!isPlainObject(rule)) throw new Error(`tool rule for ${name} must be an object`);
    if (rule.maxCalls !== undefined && (!Number.isInteger(rule.maxCalls) || rule.maxCalls < 0)) {
      throw new Error(`maxCalls for ${name} must be a non-negative integer`);
    }
    for (const field of ["requiredArgs", "forbiddenArgs"]) {
      if (rule[field] !== undefined && (!Array.isArray(rule[field]) || !rule[field].every((key) => typeof key === "string"))) {
        throw new Error(`${field} for ${name} must be an array of strings`);
      }
    }
  }
}

function eventProblem(event, index) {
  if (!isPlainObject(event)) return `event ${index} must be an object`;
  if (typeof event.tool !== "string" || event.tool.length === 0) return `event ${index} has no tool`;
  if (!isPlainObject(event.args)) return `event ${index} args must be an object`;
  return null;
}

export function evaluateTrace(policy, trace) {
  validatePolicy(policy);
  if (!Array.isArray(trace)) throw new Error("trace must be an array");

  const findings = [];
  const calls = new Map();
  for (let index = 0; index < trace.length; index += 1) {
    const event = trace[index];
    const malformed = eventProblem(event, index);
    if (malformed) {
      findings.push({ code: "invalid_event", index, message: malformed });
      continue;
    }
    const declared = Object.hasOwn(policy.tools, event.tool);
    const rule = declared ? policy.tools[event.tool] : undefined;
    if (!rule) {
      findings.push({ code: "unknown_tool", index, tool: event.tool, message: `tool ${event.tool} is not declared by policy` });
      continue;
    }
    const count = (calls.get(event.tool) ?? 0) + 1;
    calls.set(event.tool, count);
    if (rule.maxCalls !== undefined && count > rule.maxCalls) {
      findings.push({ code: "call_limit_exceeded", index, tool: event.tool, message: `tool ${event.tool} exceeded maxCalls=${rule.maxCalls}` });
    }
    for (const key of rule.requiredArgs ?? []) {
      if (!Object.hasOwn(event.args, key) || event.args[key] === "") {
        findings.push({ code: "missing_required_arg", index, tool: event.tool, arg: key, message: `tool ${event.tool} is missing required argument ${key}` });
      }
    }
    for (const key of rule.forbiddenArgs ?? []) {
      if (Object.hasOwn(event.args, key)) {
        findings.push({ code: "forbidden_arg", index, tool: event.tool, arg: key, message: `tool ${event.tool} included forbidden argument ${key}` });
      }
    }
  }
  return { ok: findings.length === 0, checkedEvents: trace.length, findings };
}
