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
const validate = ajv.compile(schemas.get("list.ref.json") as object);

const panel = {
  paramsProperty: "params",
  submitEndpoint: "/report-models/{id}/generate",
  verb: "post",
  autocompleteEndpointProperty: "url",
  titleProperty: "title",
  fileExtension: "pdf",
  submitLabel: { "pt-BR": "Gerar PDF", "en-US": "Generate PDF" },
};
const list = (action: object) => ({
  componentType: "list",
  id: "reportModels",
  title: "Modelos",
  dataSource: { endpoint: "/report-models", paramType: "query" },
  listItems: [{ property: "title", dataType: "text" }],
  contracts: [],
  callsToActionMenu: [{ icon: "file", label: "Gerar relatório", action }],
});

describe("IList.callsToActionMenu[].action.paramsPanel", () => {
  test("aceita painel completo e mínimo", () => {
    expect(validate(list({ paramsPanel: panel }))).toBe(true);
    expect(validate(list({ paramsPanel: { paramsProperty: "params", submitEndpoint: "/x/{id}" } }))).toBe(true);
  });
  test("ação sem painel continua válida", () => {
    expect(validate(list({ request: { endpoint: "/x", verb: "post" } }))).toBe(true);
  });
  test("rejeita campos obrigatórios ausentes, verbo, extensão e chave desconhecida", () => {
    expect(validate(list({ paramsPanel: { submitEndpoint: "/x" } }))).toBe(false);
    expect(validate(list({ paramsPanel: { paramsProperty: "p" } }))).toBe(false);
    expect(validate(list({ paramsPanel: { ...panel, verb: "put" } }))).toBe(false);
    expect(validate(list({ paramsPanel: { ...panel, fileExtension: ".pdf" } }))).toBe(false);
    expect(validate(list({ paramsPanel: { ...panel, extra: 1 } }))).toBe(false);
  });
  test("hardDelete, que a interface já declarava, passa a ser aceito", () => {
    expect(validate(list({ request: { endpoint: "/x", verb: "hardDelete" } }))).toBe(true);
    expect(validate(list({ request: { endpoint: "/x", verb: "purge" } }))).toBe(false);
  });
});
