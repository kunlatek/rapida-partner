import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readdirSync, readFileSync } from "fs";
import type { IE2e } from "../interfaces/e2e.interface";

const ajv = new Ajv({ strict: false });
for (const name of readdirSync(import.meta.dir).filter((f) => f.endsWith(".ref.json") || f === "project.schema.json")) {
  ajv.addSchema(JSON.parse(readFileSync(`${import.meta.dir}/${name}`, "utf8")) as object);
}
const validateE2e = ajv.getSchema("e2e.ref.json")!;
const validateProject = ajv.getSchema("project.schema.json")!;
const base = { id: "p", title: "Marca", description: "Resumo", skeleton: "backoffice" };

describe("IE2e.moduleId opcional", () => {
  test("o tipo aceita sem moduleId e com moduleId", () => {
    const all: IE2e = { framework: "playwright" };
    const one: IE2e = { framework: "playwright", moduleId: "movieModule" };
    expect(all.moduleId).toBeUndefined();
    expect(one.moduleId).toBe("movieModule");
  });

  test("o schema aceita só o framework (todos os módulos)", () => {
    expect(validateE2e({ framework: "playwright" })).toBe(true);
  });

  test("com moduleId continua igual", () => {
    expect(validateE2e({ framework: "playwright", moduleId: "movieModule" })).toBe(true);
    expect(validateE2e({ framework: "playwright", moduleId: 1 })).toBe(false);
  });

  test("o framework segue obrigatório e restrito", () => {
    expect(validateE2e({})).toBe(false);
    expect(validateE2e({ moduleId: "movieModule" })).toBe(false);
    expect(validateE2e({ framework: "cypress" })).toBe(false);
  });

  test("o IProject aceita e2e sem moduleId", () => {
    expect(validateProject({ ...base, e2e: { framework: "playwright" } })).toBe(true);
    expect(validateProject({ ...base, e2e: { framework: "playwright", moduleId: "movieModule" } })).toBe(true);
    expect(validateProject({ ...base, e2e: { moduleId: "movieModule" } })).toBe(false);
  });
});
