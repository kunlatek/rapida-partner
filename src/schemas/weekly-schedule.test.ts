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
const hours = (extra: object): object => ({
  type: "array", name: "openingHours", label: "Horário", itemLabel: "período",
  elements: [
    { type: "select", name: "weekday", dataType: "nvarchar", label: "Dia", options: [{ label: "Segunda", value: "monday" }] },
    { type: "input", name: "opensAt", dataType: "time", label: "Abre às" },
    { type: "input", name: "closesAt", dataType: "time", label: "Fecha às" },
  ],
  ...extra,
});
const project = (extra: object): object => ({
  id: "shop", title: "Shop", description: "Shop", skeleton: "backoffice", backend: [backend],
  flows: { invitation: { mainUserEmail: "owner@example.org" } },
  modules: [{ id: "hoursModule", title: "Horários", icon: "clock", components: [{
    componentType: "form", id: "hoursForm", title: "Horários",
    elements: [hours(extra)],
    contracts: [{ id: "hours", endpoint: "/hours", actions: ["create", "get"], request: { entity: "hours", fields: [{ name: "openingHours", dataType: "array" }] } }],
  }] }],
});

const assemble = (extra: object): { code: number; output: string; weekly?: unknown } => {
  const dir = mkdtempSync(join(tmpdir(), "partner-weekly-schedule-"));
  try {
    const input = join(dir, "project.ts");
    const output = join(dir, "project.json");
    writeFileSync(input, `export default ${JSON.stringify(project(extra))};`);
    const result = Bun.spawnSync([process.execPath, join(import.meta.dir, "../../index.ts"), input, output]);
    const text = result.stdout.toString() + result.stderr.toString();
    const json = result.exitCode === 0 ? JSON.parse(readFileSync(output, "utf8")) : undefined;
    return { code: result.exitCode, output: text, weekly: json?.modules[0].components[0].elements[0].weeklySchedule };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const complete = { weekdayFieldName: "weekday", opensAtFieldName: "opensAt", closesAtFieldName: "closesAt" };

test("weeklySchedule completo entra no projeto", () => {
  const result = assemble({ weeklySchedule: complete });
  expect(result.code).toBe(0);
  expect(result.weekly).toEqual(complete);
});

test("weeklySchedule aceita o aviso de nenhum dia aberto, texto ou traduzido", () => {
  expect(assemble({ weeklySchedule: { ...complete, emptyNotice: "Sempre aberta." } }).code).toBe(0);
  const translated = { ...complete, emptyNotice: { "pt-BR": "Sempre aberta.", "en-US": "Always open.", "es-ES": "Siempre abierta." } };
  expect(assemble({ weeklySchedule: translated }).weekly).toEqual(translated);
});

test("sem weeklySchedule o array continua igual", () => {
  const result = assemble({});
  expect(result.code).toBe(0);
  expect(result.weekly).toBeUndefined();
});

test("weeklySchedule sem um dos nomes de campo é recusado", () => {
  const { closesAtFieldName: _omitted, ...incomplete } = complete;
  expect(assemble({ weeklySchedule: incomplete }).code).not.toBe(0);
});

test("weeklySchedule com campo extra é recusado", () => {
  expect(assemble({ weeklySchedule: { ...complete, extra: true } }).code).not.toBe(0);
});
