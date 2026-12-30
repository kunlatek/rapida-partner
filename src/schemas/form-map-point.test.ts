import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readdirSync, readFileSync } from "fs";
import settings from "./store-settings.ref.json";

const ajv = new Ajv({ strict: false });
const schemas = new Map<string, object>();
for (const name of readdirSync(import.meta.dir).filter((f) => f.endsWith(".ref.json"))) {
  const schema = JSON.parse(readFileSync(`${import.meta.dir}/${name}`, "utf8")) as object;
  schemas.set(name, schema);
  ajv.addSchema(schema);
}
const validateElement = ajv.compile(schemas.get("form-map-point.ref.json") as object);
const validateElements = ajv.compile(schemas.get("form-one-of.ref.json") as object);
const validateSettings = new Ajv({ strict: false }).compile(settings as never);

const point = { type: "mapPoint", name: "location", label: "Localização da loja" };

describe("IFormMapPoint", () => {
  test("aceita o mínimo e o completo", () => {
    expect(validateElement(point)).toBe(true);
    expect(
      validateElement({
        ...point,
        tooltip: "Clique no mapa para marcar o ponto",
        isRequired: true,
        isDisabledOnUpdate: true,
        isHidden: false,
        space: 4,
        elementDescription: "Ponto de onde parte o raio de busca de entregadores.",
        conditions: { form: { elements: [{ key: "courierDeliveryEnabled", value: true, comparisonOperator: "===" }] } },
        businessRules: [{ rule: { description: "A loja precisa marcar o ponto antes de ligar a entrega por entregador." } }],
      }),
    ).toBe(true);
  });

  test("rejeita sem nome, sem rótulo, com nome vazio, espaço inválido e chave desconhecida", () => {
    expect(validateElement({ type: "mapPoint", label: "x" })).toBe(false);
    expect(validateElement({ type: "mapPoint", name: "location" })).toBe(false);
    expect(validateElement({ ...point, name: "" })).toBe(false);
    expect(validateElement({ ...point, space: 5 })).toBe(false);
    expect(validateElement({ ...point, isRequired: "sim" })).toBe(false);
    expect(validateElement({ ...point, latitude: -9.66 })).toBe(false);
  });

  test("é alcançado pela lista de elementos do form, no nível de cima e dentro de fieldset, tab e array", () => {
    expect(validateElements([point])).toBe(true);
    expect(validateElements([{ type: "fieldset", id: "delivery", title: "Entrega", elements: [point] }])).toBe(true);
    expect(validateElements([{ type: "tab", id: "tabs", tabs: [{ id: "delivery", title: "Entrega", elements: [point] }] }])).toBe(true);
    expect(validateElements([{ type: "array", name: "branches", label: "Filiais", elements: [{ ...point, name: "branchLocation" }] }])).toBe(true);
    expect(validateElements([{ ...point, unknownKey: 1 }])).toBe(false);
  });

  test("o valor que o elemento produz é o que IStoreSettings.location aceita", () => {
    expect(validateSettings({ location: { latitude: -9.66, longitude: -35.73 } })).toBe(true);
    expect(validateSettings({ location: { latitude: -9.66 } })).toBe(false);
  });
});
