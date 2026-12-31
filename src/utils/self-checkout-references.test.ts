import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import type { IProject } from "../interfaces/project.interface";
import schema from "../schemas/module.ref.json";
import { assertSelfCheckout } from "./self-checkout-references";

const form = (id: string) => ({ componentType: "form", id });
const totem = (addOn?: string) => ({ selfCheckout: addOn ? { addOn } : {}, components: [] });
const board = { storeOrdersBoard: { segment: "food" }, components: [form("orders")] };
const catalog = { components: [form("products"), form("stockOuts"), form("productSellingSettings")] };
const flows = { authentication: true, permission: true, workspaceSignup: { plan: { addOns: [{ key: "totem" }] } } };
const check = (modules: object[], projectFlows: object = flows) =>
  assertSelfCheckout({ modules, flows: projectFlows } as unknown as IProject);

describe("referências do selfCheckout", () => {
  test("sem o módulo, não exige nada", () => {
    expect(() => check([], {})).not.toThrow();
    expect(() => check([board], {})).not.toThrow();
  });

  test("aceita com e sem adicional, sem cadastro de empresas quando não há adicional", () => {
    expect(() => check([totem("totem"), board, catalog])).not.toThrow();
    expect(() => check([totem(), board, catalog], { authentication: true, permission: true })).not.toThrow();
  });

  test("exige fluxos, quadro, formulários, um só módulo e adicional existente", () => {
    expect(() => check([totem(), board, catalog], {})).toThrow("flows.permission");
    expect(() => check([totem(), catalog])).toThrow("storeOrdersBoard");
    for (const [index, endpoint] of ["products", "stock-outs", "product-selling-settings"].entries()) {
      const components = catalog.components.filter((_, i) => i !== index);
      expect(() => check([totem(), board, { components }])).toThrow(`/${endpoint}`);
    }
    expect(() => check([totem(), totem(), board, catalog])).toThrow("um módulo");
    expect(() => check([totem("outro"), board, catalog])).toThrow('"outro"');
    expect(() => check([totem("totem"), board, catalog], { authentication: true, permission: true })).toThrow('"totem"');
  });
});

test("schema aceita selfCheckout e recusa o que não faz parte dele", () => {
  const validate = new Ajv({ strict: false }).compile((schema as any).items.properties.selfCheckout);
  for (const valid of [{}, { addOn: "totem" }]) expect([valid, validate(valid)]).toEqual([valid, true]);
  for (const invalid of [true, { addOn: "Totem 1" }, { addOn: 1 }, { idleSeconds: 60 }]) {
    expect([invalid, validate(invalid)]).toEqual([invalid, false]);
  }
});
