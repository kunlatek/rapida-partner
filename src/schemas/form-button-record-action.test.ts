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
const validate = ajv.compile(schemas.get("form-button.ref.json") as object);
const button = { type: "button", id: "emit", label: "Emitir", actionType: "apiRequest" };
const emit = {
  method: "POST",
  endpoint: "/fiscal-documents/billing/nfe/invoices/{id}/emit",
  confirm: { "pt-BR": "Emitir agora?", "en-US": "Issue now?" },
  successMessage: "Emitida",
};
const download = { method: "GET", endpoint: "/nfe/invoices/{id}/danfe", response: "download", downloadFileName: "danfe-{id}.pdf" };

describe("IFormButton.recordAction", () => {
  test("aceita emissão com confirmação e mensagem", () => {
    expect(validate({ ...button, recordAction: emit })).toBe(true);
  });
  test("aceita download com nome de arquivo e corpo simples", () => {
    expect(validate({ ...button, recordAction: download })).toBe(true);
    expect(validate({ ...button, recordAction: { ...emit, body: { reason: "x", n: 1, ok: true, none: null }, onlyWhenEditing: false } })).toBe(true);
  });
  test("botão sem recordAction continua válido", () => {
    expect(validate(button)).toBe(true);
  });
  test("rejeita método/endpoint inválidos e chave desconhecida", () => {
    expect(validate({ ...button, recordAction: { ...emit, method: "TRACE" } })).toBe(false);
    expect(validate({ ...button, recordAction: { method: "POST" } })).toBe(false);
    expect(validate({ ...button, recordAction: { ...emit, endpoint: "" } })).toBe(false);
    expect(validate({ ...button, recordAction: { ...emit, extra: 1 } })).toBe(false);
  });
  test("rejeita corpo com objeto aninhado e response inválido", () => {
    expect(validate({ ...button, recordAction: { ...emit, body: { a: { b: 1 } } } })).toBe(false);
    expect(validate({ ...button, recordAction: { ...emit, response: "file" } })).toBe(false);
  });
  test("downloadFileName só com response download", () => {
    expect(validate({ ...button, recordAction: { ...emit, downloadFileName: "a.pdf" } })).toBe(false);
    expect(validate({ ...button, recordAction: { ...emit, response: "message", downloadFileName: "a.pdf" } })).toBe(false);
  });
});
