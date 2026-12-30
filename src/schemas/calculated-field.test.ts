import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readdirSync, readFileSync } from "fs";

const ajv = new Ajv({ strict: false });
const schemas = new Map<string, object>();
for (const name of readdirSync(import.meta.dir).filter((f) => f.endsWith(".ref.json"))) {
  const schema = JSON.parse(readFileSync(`${import.meta.dir}/${name}`, "utf8")) as object;
  schemas.set(name, schema);
  ajv.addSchema(schema);
}
const validate = ajv.compile({
  type: "object",
  properties: { elements: { $ref: "form-one-of.ref.json" } },
});
const check = (field: object): boolean => validate({ elements: [field] }) as boolean;

const numeric = { type: "numeric", name: "financeAmount", label: "Valor" };
const date = { type: "datepicker", name: "nextFollowUpDate", label: "Retorno" };

describe("ICalculatedField em numeric e datepicker", () => {
  test("aceita fórmula simples, soma(...), + N dias, when e onlyWhenEmpty", () => {
    expect(check({ ...numeric, calculated: { formula: "principalAmount + interestAmount - discountAmount" } })).toBe(true);
    expect(check({ ...numeric, calculated: { formula: "soma(salesOrderItems, quantity * unitPrice)" } })).toBe(true);
    expect(
      check({
        ...date,
        calculated: {
          formula: "sentDate + 2 dias",
          when: [{ key: "status", value: "sent", comparisonOperator: "===" }],
          onlyWhenEmpty: true,
        },
      }),
    ).toBe(true);
    expect(check(numeric)).toBe(true);
    expect(check(date)).toBe(true);
  });
  test("rejeita calculated em input e select", () => {
    expect(check({ type: "input", dataType: "text", name: "a", label: "A" })).toBe(true);
    expect(check({ type: "select", dataType: "text", name: "a", label: "A", options: [] })).toBe(true);
    expect(check({ type: "input", dataType: "text", name: "a", label: "A", calculated: { formula: "b + c" } })).toBe(false);
    expect(check({ type: "select", dataType: "text", name: "a", label: "A", options: [], calculated: { formula: "b + c" } })).toBe(false);
  });
  test("rejeita fórmula vazia, ausente, tipo errado, chave desconhecida e when inválido", () => {
    expect(check({ ...numeric, calculated: { formula: "" } })).toBe(false);
    expect(check({ ...numeric, calculated: { formula: "   " } })).toBe(false);
    expect(check({ ...numeric, calculated: {} })).toBe(false);
    expect(check({ ...numeric, calculated: { formula: 1 } })).toBe(false);
    expect(check({ ...numeric, calculated: { formula: "a + b", extra: true } })).toBe(false);
    expect(check({ ...numeric, calculated: { formula: "a + b", onlyWhenEmpty: "sim" } })).toBe(false);
    expect(check({ ...numeric, calculated: { formula: "a + b", when: [{ key: "status" }] } })).toBe(false);
  });
});
