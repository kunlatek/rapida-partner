import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const backend = {
  framework: "nest", environment: "dev", isActiveEnvironment: true, jwtSecret: "fixture",
  database: {
    provider: "mongodb", connectionString: "mongodb://localhost/test",
    credentials: { username: "test", password: "test", host: "localhost", databaseName: "test" },
  },
};
const cityForm = (isSharedReference: unknown): object => ({
  componentType: "form", id: "cityForm", title: "Cidade", isSharedReference,
  elements: [{ type: "input", name: "name", dataType: "nvarchar", label: "Nome", isRequired: true }],
  contracts: [{
    id: "cities", endpoint: "/cities", actions: ["create", "get"],
    request: { entity: "cities", fields: [{ name: "name", dataType: "nvarchar", isRequired: true }] },
  }],
});
const project = (isSharedReference: unknown): object => ({
  id: "shop", title: "Shop", description: "Shop", skeleton: "backoffice", backend: [backend],
  flows: { invitation: { mainUserEmail: "owner@example.org" } },
  modules: [{ id: "locationModule", title: "Locais", icon: "map", components: [cityForm(isSharedReference)] }],
});

const assemble = (isSharedReference: unknown): { code: number; output: string; json?: { modules: { components: { isSharedReference?: unknown }[] }[] } } => {
  const dir = mkdtempSync(join(tmpdir(), "partner-shared-reference-"));
  try {
    const input = join(dir, "project.ts");
    const output = join(dir, "project.json");
    writeFileSync(input, `export default ${JSON.stringify(project(isSharedReference))};`);
    const result = Bun.spawnSync([process.execPath, join(import.meta.dir, "../../index.ts"), input, output]);
    const text = result.stdout.toString() + result.stderr.toString();
    return { code: result.exitCode, output: text, json: result.exitCode === 0 ? JSON.parse(readFileSync(output, "utf8")) : undefined };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test("isSharedReference verdadeiro e falso entram no projeto", () => {
  for (const value of [true, false]) {
    const result = assemble(value);
    expect(result.code).toBe(0);
    expect(result.json?.modules[0].components[0].isSharedReference).toBe(value);
  }
});

test("sem isSharedReference o form continua igual", () => {
  const result = assemble(undefined);
  expect(result.code).toBe(0);
  expect(result.json?.modules[0].components[0].isSharedReference).toBeUndefined();
});

test("isSharedReference que não é booleano é recusado", () => {
  const result = assemble("sim");
  expect(result.code).not.toBe(0);
  expect(result.output).toContain("isSharedReference");
});
