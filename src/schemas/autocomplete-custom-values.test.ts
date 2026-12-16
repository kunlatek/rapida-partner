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
const districts = (extra: object): object => ({
  type: "autocomplete", name: "districts", dataType: "nvarchar", label: "Bairros",
  optionsApi: { endpoint: "/neighborhoods", labelField: ["name"], valueField: "name", paramsToFilter: ["name"], paramType: "query", relatedEntity: "neighborhoods" },
  ...extra,
});
const project = (extra: object): object => ({
  id: "shop", title: "Shop", description: "Shop", skeleton: "backoffice", backend: [backend],
  flows: { invitation: { mainUserEmail: "owner@example.org" } },
  modules: [{ id: "areaModule", title: "Áreas", icon: "map", components: [{
    componentType: "form", id: "areaForm", title: "Área",
    elements: [districts(extra)],
    contracts: [{ id: "areas", endpoint: "/areas", actions: ["create", "get"], request: { entity: "areas", fields: [{ name: "districts", dataType: "nvarchar" }] } }],
  }] }],
});

const assemble = (extra: object): { code: number; output: string; allow?: unknown } => {
  const dir = mkdtempSync(join(tmpdir(), "partner-custom-values-"));
  try {
    const input = join(dir, "project.ts");
    const output = join(dir, "project.json");
    writeFileSync(input, `export default ${JSON.stringify(project(extra))};`);
    const result = Bun.spawnSync([process.execPath, join(import.meta.dir, "../../index.ts"), input, output]);
    const text = result.stdout.toString() + result.stderr.toString();
    const json = result.exitCode === 0 ? JSON.parse(readFileSync(output, "utf8")) : undefined;
    return { code: result.exitCode, output: text, allow: json?.modules[0].components[0].elements[0].allowCustomValues };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test("allowCustomValues com isMultiple entra no projeto", () => {
  const result = assemble({ isMultiple: true, allowCustomValues: true });
  expect(result.code).toBe(0);
  expect(result.allow).toBe(true);
});

test("sem allowCustomValues o autocomplete continua igual", () => {
  expect(assemble({ isMultiple: true }).allow).toBeUndefined();
  expect(assemble({}).code).toBe(0);
});

test("allowCustomValues sem isMultiple é recusado", () => {
  const result = assemble({ allowCustomValues: true });
  expect(result.code).not.toBe(0);
  expect(result.output).toContain("isMultiple");
});

test("allowCustomValues falso sem isMultiple é aceito; valor que não é booleano é recusado", () => {
  expect(assemble({ allowCustomValues: false }).code).toBe(0);
  const result = assemble({ isMultiple: true, allowCustomValues: "sim" });
  expect(result.code).not.toBe(0);
  expect(result.output).toContain("allowCustomValues");
});
