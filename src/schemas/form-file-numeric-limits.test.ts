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
const fileSchema = schemas.get("form-file.ref.json") as object;
const numericSchema = schemas.get("form-numeric.ref.json") as object;

const file = { type: "file", name: "v", label: "v", storageConfig: { path: "a", fileNameStrategy: "uuid", visibility: "private" } };
const numeric = { type: "numeric", name: "n", label: "n" };

describe("IFormFile.maxDurationSeconds", () => {
  const validate = ajv.compile(fileSchema);
  test("aceita número positivo e ausência", () => {
    expect(validate({ ...file, maxDurationSeconds: 30 })).toBe(true);
    expect(validate(file)).toBe(true);
  });
  test("rejeita texto e zero", () => {
    expect(validate({ ...file, maxDurationSeconds: "30" })).toBe(false);
    expect(validate({ ...file, maxDurationSeconds: 0 })).toBe(false);
  });
});

describe("IFormNumericInput.min/max/step", () => {
  const validate = ajv.compile(numericSchema);
  test("aceita números e ausência", () => {
    expect(validate({ ...numeric, min: 0, max: 100, step: 0.5 })).toBe(true);
    expect(validate(numeric)).toBe(true);
  });
  test("rejeita texto e step não positivo", () => {
    expect(validate({ ...numeric, max: "100" })).toBe(false);
    expect(validate({ ...numeric, step: 0 })).toBe(false);
  });
});
