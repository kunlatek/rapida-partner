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
const validate = ajv.compile(schemas.get("form-input.ref.json") as object);
const input = { type: "input", name: "body", label: "Corpo" };

describe("IFormInput dataType markdown", () => {
  test("aceita markdown sem storageConfig", () => {
    expect(validate({ ...input, dataType: "markdown" })).toBe(true);
    expect(validate({ ...input, dataType: "markdown", isRequired: true })).toBe(true);
  });
  test("segue aceitando wysiwyg e rejeita dataType desconhecido", () => {
    expect(validate({ ...input, dataType: "wysiwyg" })).toBe(true);
    expect(validate({ ...input, dataType: "marcdown" })).toBe(false);
  });
});
