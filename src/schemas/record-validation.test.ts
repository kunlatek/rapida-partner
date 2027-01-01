import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readdirSync, readFileSync } from "fs";

const ajv = new Ajv({ strict: false });
for (const name of readdirSync(import.meta.dir).filter((f) => f.endsWith(".ref.json"))) {
  ajv.addSchema(JSON.parse(readFileSync(`${import.meta.dir}/${name}`, "utf8")) as object);
}
const validateForm = ajv.compile({
  type: "object",
  properties: { elements: { $ref: "form-one-of.ref.json" } },
});
const validateContract = ajv.compile({ $ref: "form-contract.ref.json" });

const date = { type: "datepicker", name: "referenceEndDate", label: "Fim" };
const checkElement = (element: object): boolean => validateForm({ elements: [element] }) as boolean;

const contract = (validations: unknown) => ({
  id: "taxRates",
  endpoint: "/tax-rates",
  actions: ["create", "get", "update"],
  request: { entity: "taxRates", fields: [{ name: "validFrom", dataType: "date" }], validations },
});
const checkContract = (validations: unknown): boolean => validateContract(contract(validations)) as boolean;

const noOverlap = {
  noOverlap: { start: "validFrom", end: "validTo", sameValueIn: ["taxId"] },
  message: "Já existe vigência deste imposto nesse período",
};
const sumAtMost = {
  sumAtMost: {
    field: "allocationValue",
    max: 100,
    sameValueIn: ["payableReceivableAccountId"],
    when: [{ key: "allocationType", value: "percentage", comparisonOperator: "===" }],
  },
};

describe("IFormDatePicker.notBefore", () => {
  test("aceita o nome de outro campo em datepicker, e datepicker sem notBefore continua válido", () => {
    expect(checkElement({ ...date, notBefore: "referenceStartDate" })).toBe(true);
    expect(checkElement(date)).toBe(true);
  });
  test("rejeita notBefore vazio, não texto e em elemento que não é datepicker", () => {
    expect(checkElement({ ...date, notBefore: "" })).toBe(false);
    expect(checkElement({ ...date, notBefore: "  " })).toBe(false);
    expect(checkElement({ ...date, notBefore: 1 })).toBe(false);
    expect(checkElement({ type: "input", dataType: "text", name: "a", label: "A" })).toBe(true);
    expect(checkElement({ type: "input", dataType: "text", name: "a", label: "A", notBefore: "b" })).toBe(false);
    expect(checkElement({ type: "numeric", name: "a", label: "A", notBefore: "b" })).toBe(false);
  });
});

describe("IContractRequest.validations", () => {
  test("aceita noOverlap, sumAtMost, os dois juntos e contrato sem validations", () => {
    expect(checkContract([noOverlap])).toBe(true);
    expect(checkContract([sumAtMost])).toBe(true);
    expect(checkContract([noOverlap, sumAtMost, { noOverlap: { start: "a", end: "b" } }])).toBe(true);
    expect(checkContract([{ ...noOverlap, message: { "pt-BR": "Cruza", "en-US": "Overlaps" } }])).toBe(true);
    expect(checkContract([{ sumAtMost: { field: "pct", max: 0 } }])).toBe(true);
    expect(validateContract({ ...contract(undefined) })).toBe(true);
  });
  test("rejeita lista vazia e item sem nenhuma ou com as duas validações", () => {
    expect(checkContract([])).toBe(false);
    expect(checkContract([{ message: "x" }])).toBe(false);
    expect(checkContract([{ noOverlap: { start: "a", end: "b" }, sumAtMost: { field: "a", max: 1 } }])).toBe(false);
  });
  test("rejeita noOverlap sem start, sem end ou com grupo vazio", () => {
    expect(checkContract([{ noOverlap: { end: "validTo" } }])).toBe(false);
    expect(checkContract([{ noOverlap: { start: "validFrom" } }])).toBe(false);
    expect(checkContract([{ noOverlap: { start: "", end: "validTo" } }])).toBe(false);
    expect(checkContract([{ noOverlap: { start: "a", end: "b", sameValueIn: [] } }])).toBe(false);
    expect(checkContract([{ noOverlap: { start: "a", end: "b", extra: true } }])).toBe(false);
  });
  test("rejeita sumAtMost sem field, sem max, com max que não é número, when inválido ou chave desconhecida", () => {
    expect(checkContract([{ sumAtMost: { max: 100 } }])).toBe(false);
    expect(checkContract([{ sumAtMost: { field: "allocationValue" } }])).toBe(false);
    expect(checkContract([{ sumAtMost: { field: "allocationValue", max: "100" } }])).toBe(false);
    expect(checkContract([{ sumAtMost: { field: "a", max: 1, when: [{ key: "x" }] } }])).toBe(false);
    expect(checkContract([{ sumAtMost: { field: "a", max: 1, sameValueIn: [""] } }])).toBe(false);
    expect(checkContract([{ sumAtMost: { field: "a", max: 1, extra: 1 } }])).toBe(false);
    expect(checkContract([{ ...sumAtMost, extra: 1 }])).toBe(false);
  });
});
