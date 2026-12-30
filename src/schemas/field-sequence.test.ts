import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readdirSync, readFileSync } from "fs";

const ajv = new Ajv({ strict: false });
for (const name of readdirSync(import.meta.dir).filter((f) => f.endsWith(".ref.json"))) {
  ajv.addSchema(JSON.parse(readFileSync(`${import.meta.dir}/${name}`, "utf8")) as object);
}
const validate = ajv.compile({
  type: "object",
  properties: { elements: { $ref: "form-one-of.ref.json" } },
});

const input = { type: "input", dataType: "text", name: "identifier", label: "Código" };
const check = (sequence: unknown, extra: object = {}): boolean =>
  validate({ elements: [{ ...input, ...extra, sequence }] }) as boolean;

describe("IFormInput.sequence", () => {
  test("aceita os dois exemplos da issue e cada opção", () => {
    expect(check({ format: "{projectId.identifier}-{nº:2}", countsWithin: "projectId", startsAt: 0 })).toBe(true);
    expect(check({ format: "{nº}/{ano}", restartsEvery: "year" })).toBe(true);
    expect(check({ format: "{nº}" })).toBe(true);
    expect(check({ format: "OS-{nº:6}", startsAt: 1000 })).toBe(true);
  });
  test("aceita os tipos textuais e input sem sequence continua válido", () => {
    for (const dataType of ["text", "char", "nchar", "varchar", "varchar2", "nvarchar"]) {
      expect(check({ format: "{nº}" }, { dataType })).toBe(true);
    }
    expect(validate({ elements: [input] })).toBe(true);
  });
  test("rejeita format sem o número, vazio ou com dígitos inválidos", () => {
    expect(check({ format: "{ano}" })).toBe(false);
    expect(check({ format: "" })).toBe(false);
    expect(check({ format: "OS-{n}" })).toBe(false);
    expect(check({ format: "OS-{nº:0}" })).toBe(false);
    expect(check({ format: "OS-{nº:}" })).toBe(false);
    expect(check({ format: 1 })).toBe(false);
    expect(check({})).toBe(false);
  });
  test("rejeita countsWithin vazio, restartsEvery desconhecido, startsAt inválido e chave desconhecida", () => {
    expect(check({ format: "{nº}", countsWithin: "" })).toBe(false);
    expect(check({ format: "{nº}", restartsEvery: "month" })).toBe(false);
    expect(check({ format: "{nº}", startsAt: -1 })).toBe(false);
    expect(check({ format: "{nº}", startsAt: 1.5 })).toBe(false);
    expect(check({ format: "{nº}", startsAt: "1" })).toBe(false);
    expect(check({ format: "{nº}", extra: true })).toBe(false);
    expect(check("{nº}")).toBe(false);
  });
  test("rejeita sequence em input que não é de texto", () => {
    for (const dataType of ["number", "integer", "date", "email", "password", "markdown", "longtext", "boolean"]) {
      expect(check({ format: "{nº}" }, { dataType })).toBe(false);
    }
  });
});
