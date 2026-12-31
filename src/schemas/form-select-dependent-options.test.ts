import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readdirSync, readFileSync } from "fs";

const ajv = new Ajv({ strict: false });
const schemas = new Map<string, object>();
for (const name of readdirSync(import.meta.dir).filter((f) => f.endsWith(".ref.json"))) {
  const schema = JSON.parse(readFileSync(`${import.meta.dir}/${name}`, "utf8")) as { $id?: string };
  schemas.set(name, schema);
  ajv.addSchema(schema);
}
const validate = ajv.compile(schemas.get("form-select.ref.json") as object);

const base = { type: "select", name: "payoutDay", dataType: "text", label: "Dia" };
const optionsApi = {
  endpoint: "/accounts",
  labelField: ["name"],
  valueField: "_id",
  paramsToFilter: [],
  paramType: "query",
  relatedEntity: "account",
};
const byValue = {
  dependsOn: "cycle",
  optionsByValue: {
    weekly: [{ label: "Segunda", value: "1" }],
    monthly: [{ label: "Dia 1", value: "1" }, { label: "Dia 15", value: "15" }],
  },
};
const stringList = {
  dependsOn: "appointmentDate",
  stringListApi: { endpoint: "/appointments/availability/slots", paramName: "date", paramValueFormat: "isoDate", excludeCurrentRecordParam: "excludeId" },
};

describe("IFormSelect.optionsDependentOn", () => {
  test("aceita opções por valor do outro campo", () => {
    expect(validate({ ...base, optionsDependentOn: byValue })).toBe(true);
  });
  test("aceita lista de textos vinda de endpoint, com e sem opcionais", () => {
    expect(validate({ ...base, optionsDependentOn: stringList })).toBe(true);
    expect(
      validate({ ...base, optionsDependentOn: { dependsOn: "d", stringListApi: { endpoint: "/x", paramName: "date" }, clearInvalidValue: false } }),
    ).toBe(true);
  });
  test("select com options ou optionsApi continua válido (retrocompatível)", () => {
    expect(validate({ ...base, options: [{ label: "A", value: "a" }] })).toBe(true);
    expect(validate({ ...base, optionsApi })).toBe(true);
  });
  test("rejeita nenhuma fonte de opções e fontes combinadas", () => {
    expect(validate(base)).toBe(false);
    expect(validate({ ...base, options: [{ label: "A", value: "a" }], optionsDependentOn: byValue })).toBe(false);
    expect(validate({ ...base, optionsApi, optionsDependentOn: byValue })).toBe(false);
  });
  test("rejeita dependentOn sem fonte ou com as duas fontes", () => {
    expect(validate({ ...base, optionsDependentOn: { dependsOn: "cycle" } })).toBe(false);
    expect(validate({ ...base, optionsDependentOn: { ...byValue, stringListApi: stringList.stringListApi } })).toBe(false);
  });
  test("rejeita dependsOn ausente ou vazio, formato inválido e chave desconhecida", () => {
    expect(validate({ ...base, optionsDependentOn: { optionsByValue: byValue.optionsByValue } })).toBe(false);
    expect(validate({ ...base, optionsDependentOn: { ...byValue, dependsOn: "" } })).toBe(false);
    expect(
      validate({ ...base, optionsDependentOn: { dependsOn: "d", stringListApi: { endpoint: "/x", paramName: "date", paramValueFormat: "br" } } }),
    ).toBe(false);
    expect(validate({ ...base, optionsDependentOn: { ...byValue, extra: true } })).toBe(false);
    expect(validate({ ...base, optionsDependentOn: { dependsOn: "d", stringListApi: { paramName: "date" } } })).toBe(false);
  });
  test("rejeita opção sem label ou valor dentro de optionsByValue", () => {
    expect(validate({ ...base, optionsDependentOn: { dependsOn: "c", optionsByValue: { a: [{ value: "1" }] } } })).toBe(false);
    expect(validate({ ...base, optionsDependentOn: { dependsOn: "c", optionsByValue: { a: [{ label: "x" }] } } })).toBe(false);
  });
});

describe("IFormSelect.defaultValue", () => {
  const withOptions = { ...base, options: [{ label: "Semanal", value: "weekly" }, { label: "Dia 15", value: 15 }] };
  test("aceita texto, número, booleano e lista (isMultiple)", () => {
    expect(validate({ ...withOptions, defaultValue: "weekly" })).toBe(true);
    expect(validate({ ...withOptions, defaultValue: 15 })).toBe(true);
    expect(validate({ ...withOptions, defaultValue: false })).toBe(true);
    expect(validate({ ...withOptions, isMultiple: true, defaultValue: ["weekly", 15] })).toBe(true);
  });
  test("recusa objeto e lista com objeto", () => {
    expect(validate({ ...withOptions, defaultValue: { a: 1 } })).toBe(false);
    expect(validate({ ...withOptions, defaultValue: [{ a: 1 }] })).toBe(false);
  });
});
