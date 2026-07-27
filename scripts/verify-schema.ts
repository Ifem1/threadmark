import { existsSync, readFileSync } from "node:fs";
import { finalizedReadClient } from "../src/lib/genlayer/client";
import { requireContractAddress, THREADMARK_METHODS } from "../src/lib/genlayer/contract";

type SchemaNode = Record<string, unknown>;

function loadEnvFile(path: string) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index < 0) continue;
    const key = trimmed.slice(0, index);
    const value = trimmed.slice(index + 1);
    process.env[key] ??= value;
  }
}

function collectFunctionNames(schema: unknown): Set<string> {
  const names = new Set<string>();
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    const record = node as SchemaNode;
    if (record.methods && typeof record.methods === "object" && !Array.isArray(record.methods)) {
      Object.keys(record.methods as SchemaNode).forEach((name) => names.add(name));
    }
    for (const key of ["name", "functionName", "method", "id"]) {
      const value = record[key];
      if (typeof value === "string") names.add(value);
    }
    for (const value of Object.values(record)) visit(value);
  };
  visit(schema);
  return names;
}

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");
  const address = requireContractAddress();
  const schema = await finalizedReadClient.getContractSchema(address);
  const actual = collectFunctionNames(schema);
  const expected = Object.values(THREADMARK_METHODS);
  const missing = expected.filter((name) => !actual.has(name));
  if (missing.length) {
    throw new Error(`Contract schema is missing frontend methods: ${missing.join(", ")}`);
  }
  console.log(`Schema verified for ${address}: ${expected.length} frontend methods found.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
