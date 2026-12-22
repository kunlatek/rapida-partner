import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readdirSync, readFileSync } from "fs";

const ajv = new Ajv({ strict: false });
const schemas = new Map<string, object>();
for (const name of readdirSync(import.meta.dir).filter((f) => f.endsWith(".json") && (f.endsWith(".ref.json") || f === "project.schema.json"))) {
  const schema = JSON.parse(readFileSync(`${import.meta.dir}/${name}`, "utf8")) as object;
  schemas.set(name, schema);
  ajv.addSchema(schema);
}
const validate = ajv.getSchema("project.schema.json")!;
const base = { id: "p", title: "Marca", skeleton: "backoffice" };
const errorsOn = (project: object) => (validate(project) ? [] : (validate.errors ?? []).filter((e) => e.instancePath.startsWith("/description")));

describe("IProject.description TTranslatable", () => {
  test("aceita string simples", () => {
    expect(errorsOn({ ...base, description: "Resumo" })).toEqual([]);
  });
  test("aceita mapa por idioma", () => {
    expect(errorsOn({ ...base, description: { "pt-BR": "Resumo", "en-US": "Summary" } })).toEqual([]);
  });
  test("recusa idioma desconhecido, valor não textual e mapa vazio", () => {
    expect(errorsOn({ ...base, description: { "fr-FR": "x" } }).length).toBeGreaterThan(0);
    expect(errorsOn({ ...base, description: { "pt-BR": 1 } }).length).toBeGreaterThan(0);
    expect(errorsOn({ ...base, description: {} }).length).toBeGreaterThan(0);
  });
  test("title segue string", () => {
    expect(validate({ ...base, title: { "pt-BR": "x" }, description: "d" })).toBe(false);
  });
});
