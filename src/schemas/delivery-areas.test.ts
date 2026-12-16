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
const project = (defaults: unknown): object => ({
  id: "shop", title: "Shop", description: "Shop", skeleton: "backoffice", backend: [backend],
  flows: { invitation: { mainUserEmail: "owner@example.org" } },
  store: { defaults },
});

const assemble = (defaults: unknown): { code: number; output: string; json?: { store: { defaults: Record<string, unknown> } } } => {
  const dir = mkdtempSync(join(tmpdir(), "partner-delivery-areas-"));
  try {
    const input = join(dir, "project.ts");
    const output = join(dir, "project.json");
    writeFileSync(input, `export default ${JSON.stringify(project(defaults))};`);
    const result = Bun.spawnSync([process.execPath, join(import.meta.dir, "../../index.ts"), input, output]);
    const text = result.stdout.toString() + result.stderr.toString();
    return { code: result.exitCode, output: text, json: result.exitCode === 0 ? JSON.parse(readFileSync(output, "utf8")) : undefined };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const area = { city: "Maceió", state: "AL", districts: ["Centro", "Ponta Verde"], price: 6, deliveryTime: "40 a 60 min" };

test("deliveryAreas: duas linhas da mesma cidade e prazo opcional entram no projeto", () => {
  const areas = [area, { city: "Maceió", state: "AL", districts: ["Jacintinho"], price: 9 }];
  const result = assemble({ deliveryAreas: areas, freeShippingAbove: 80 });
  expect(result.code).toBe(0);
  expect(result.json?.store.defaults.deliveryAreas).toEqual(areas);
});

test("dados antigos continuam aceitos: deliveryDistricts e districtDeliveryEnabled", () => {
  const result = assemble({ districtDeliveryEnabled: true, deliveryDistricts: [{ name: "Centro", price: 5 }] });
  expect(result.code).toBe(0);
});

test("o frete por CEP saiu: originZipCode e shippingRanges são recusados", () => {
  expect(assemble({ originZipCode: "57035000" }).code).not.toBe(0);
  expect(assemble({ shippingRanges: [{ zipCodeStart: "57000000", zipCodeEnd: "57099999", price: 10, deliveryDays: 3 }] }).code).not.toBe(0);
});

test("deliveryAreas inválido é recusado pelo schema", () => {
  const invalid: [string, unknown][] = [
    ["UF em minúsculo", [{ ...area, state: "al" }]],
    ["sem bairros", [{ ...area, districts: [] }]],
    ["bairro repetido", [{ ...area, districts: ["Centro", "Centro"] }]],
    ["sem cidade", [{ state: "AL", districts: ["Centro"], price: 6 }]],
    ["taxa negativa", [{ ...area, price: -1 }]],
    ["campo desconhecido", [{ ...area, zip: "57000000" }]],
  ];
  for (const [motivo, areas] of invalid) {
    const result = assemble({ deliveryAreas: areas });
    expect(result.code, motivo).not.toBe(0);
    expect(result.output, motivo).toContain("deliveryAreas");
  }
}, 60_000);
