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
const validate = ajv.compile(schemas.get("form-datepicker.ref.json") as object);
const date = { type: "datepicker", name: "appointmentDate", label: "Data" };
const api = {
  endpoint: "/appointments/availability/dates",
  fromParamName: "from",
  daysParamName: "days",
  windowDays: 60,
  excludeCurrentRecordParam: "excludeId",
  maxSuggestions: 14,
  restrictToAvailable: true,
};

describe("IFormDatePicker.availableDatesApi", () => {
  test("aceita completo e mínimo; datepicker sem o campo segue válido", () => {
    expect(validate({ ...date, availableDatesApi: api })).toBe(true);
    expect(validate({ ...date, availableDatesApi: { endpoint: "/x" } })).toBe(true);
    expect(validate(date)).toBe(true);
  });
  test("rejeita sem endpoint, janela inválida, tipo errado e chave desconhecida", () => {
    expect(validate({ ...date, availableDatesApi: { windowDays: 5 } })).toBe(false);
    expect(validate({ ...date, availableDatesApi: { ...api, windowDays: 0 } })).toBe(false);
    expect(validate({ ...date, availableDatesApi: { ...api, maxSuggestions: 1.5 } })).toBe(false);
    expect(validate({ ...date, availableDatesApi: { ...api, restrictToAvailable: "sim" } })).toBe(false);
    expect(validate({ ...date, availableDatesApi: { ...api, extra: 1 } })).toBe(false);
  });
});
