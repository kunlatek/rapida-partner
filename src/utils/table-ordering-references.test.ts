import { expect, test } from "bun:test";
import type { IProject } from "../interfaces/project.interface";
import { assertTableOrdering } from "./table-ordering-references";

const active = { environment: "dev", isActiveEnvironment: true };
const auth = { issuer: "store", audience: "seller", privateKey: "test" };
const ordering = { tableOrdering: true, sellerServiceAuth: auth };
const check = (backend: object[], seller: object = {}) =>
  assertTableOrdering({ backend, ...seller } as unknown as IProject);

test("ignora pedido desativado e ambientes inativos", () => {
  check([{ ...active, marketplace: { tableOrdering: false, menuTranslations: true } },
    { ...active, isActiveEnvironment: false, marketplace: { tableOrdering: true } }]);
});

test("loja exige autenticação e vendedor por ambiente ativo", () => {
  const store = (marketplace: object) => ({ ...active, marketplace });
  const single = store({ ...ordering, sellerWorkspaceId: "seller" });
  check([single, store({ ...ordering, multiStore: true })]);
  expect(() => check([store({ tableOrdering: true, multiStore: true })])).toThrow("sellerServiceAuth");
  expect(() => check([single, store({ ...ordering, sellerWorkspaceId: " " })])).toThrow("sellerWorkspaceId");
});

const form = (id: string) => ({ componentType: "form", id });
const cash = { cashShift: { tableOrdering: { storeUrl: "https://store.test" } }, components: [] };
const board = { storeOrdersBoard: { segment: "food" }, components: [form("orders")] };
const catalog = { components: [form("products"), form("stockOuts"), form("productSellingSettings")] };
const seller = { modules: [cash, board, catalog], flows: { authentication: true, permission: true } };
const trusted = { ...active, trustedCallers: [{ id: "store" }] };

test("vendedor exige chamadores confiáveis em cada ambiente ativo", () => {
  check([trusted], seller);
  expect(() => check([], seller)).toThrow("backend ativo");
  expect(() => check([trusted, { ...active, environment: "demo", trustedCallers: [] }], seller)).toThrow("demo");
});

test("vendedor exige os fluxos, quadro e formulários da comanda", () => {
  expect(() => check([trusted], { ...seller, flows: {} })).toThrow("permission");
  expect(() => check([trusted], { ...seller, modules: [cash, catalog] })).toThrow("storeOrdersBoard");
  for (const [index, endpoint] of ["products", "stock-outs", "product-selling-settings"].entries()) {
    const components = catalog.components.filter((_, i) => i !== index);
    expect(() => check([trusted], { ...seller, modules: [cash, board, { components }] })).toThrow("/" + endpoint);
  }
});
