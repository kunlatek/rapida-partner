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
const project = (specialDates: unknown): object => ({
  id: "shop", title: "Shop", description: "Shop", skeleton: "backoffice", backend: [backend],
  flows: { invitation: { mainUserEmail: "owner@example.org" } },
  store: { defaults: { specialDates } },
});

const assemble = (specialDates: unknown): { code: number; output: string; json?: { store: { defaults: { specialDates: unknown } } } } => {
  const dir = mkdtempSync(join(tmpdir(), "partner-special-dates-"));
  try {
    const input = join(dir, "project.ts");
    const output = join(dir, "project.json");
    writeFileSync(input, `export default ${JSON.stringify(project(specialDates))};`);
    const result = Bun.spawnSync([process.execPath, join(import.meta.dir, "../../index.ts"), input, output]);
    const text = result.stdout.toString() + result.stderr.toString();
    return { code: result.exitCode, output: text, json: result.exitCode === 0 ? JSON.parse(readFileSync(output, "utf8")) : undefined };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test("specialDates: dia fechado, horário especial e dois períodos na mesma data entram no projeto", () => {
  const dates = [
    { date: "2026-12-25", closed: true },
    { date: "2026-12-24", opensAt: "09:00", closesAt: "13:00" },
    { date: "2026-12-24", closed: false, opensAt: "18:00", closesAt: "02:00" },
  ];
  const result = assemble(dates);
  expect(result.code).toBe(0);
  expect(result.json?.store.defaults.specialDates).toEqual(dates);
});

test("specialDates: sem o campo o projeto continua montando", () => {
  expect(assemble(undefined).code).toBe(0);
});

test.each([
  ["dia aberto sem horário", [{ date: "2026-12-24" }], "specialDates[0].opensAt: Propriedade obrigatória ausente"],
  ["dia explicitamente aberto sem horário", [{ date: "2026-12-24", closed: false, opensAt: "09:00" }], "specialDates[0].closesAt: Propriedade obrigatória ausente"],
  ["data fora do formato AAAA-MM-DD", [{ date: "25/12/2026", closed: true }], "specialDates[0].date: Valor"],
  ["mês inexistente", [{ date: "2026-13-01", closed: true }], "specialDates[0].date: Valor"],
  ["hora 24:00", [{ date: "2026-12-24", opensAt: "24:00", closesAt: "13:00" }], "specialDates[0].opensAt: Valor"],
  ["minuto 60", [{ date: "2026-12-24", opensAt: "09:00", closesAt: "12:60" }], "specialDates[0].closesAt: Valor"],
  ["campo desconhecido", [{ date: "2026-12-24", closed: true, name: "Natal" }], "specialDates[0].name: Propriedade desconhecida"],
])("specialDates: recusa %s", (_nome, dates, motivo) => {
  const result = assemble(dates);
  expect(result.code).toBe(1);
  expect(result.output).toContain(motivo);
});
