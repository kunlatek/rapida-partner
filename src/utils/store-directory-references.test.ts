import { expect, test } from "bun:test";
import type { IProject } from "../interfaces/project.interface";
import { assertStoreDirectory } from "./store-directory-references";

const check = (project: object) => assertStoreDirectory(project as unknown as IProject);
const store = (marketplace: object, isActiveEnvironment = true) => ({ environment: "dev", isActiveEnvironment, marketplace });

test("directory exige multiStore e não vale com defaultStoreSlug", () => {
  check({ backend: [store({ directory: {}, multiStore: true })] });
  check({ backend: [store({ directory: {}, defaultStoreSlug: "x" }, false)] });
  expect(() => check({ backend: [store({ directory: {} })] })).toThrow("multiStore");
  expect(() => check({ backend: [store({ directory: {}, multiStore: true, defaultStoreSlug: "gustumo" })] })).toThrow("defaultStoreSlug");
});

const form = (id: string, endpoint?: string) => ({ componentType: "form", id, contracts: endpoint ? [{ id, endpoint }] : undefined });
const catalog = { modules: [{ components: [form("productCategory", "product-categories"), form("product", "products"), form("productSellingSettings", "/product-selling-settings")] }] };
const directory = { categoriesEndpoint: "product-categories", productsEndpoint: "products", productCategoryField: "categoryId" };
const signup = (publicDirectory: unknown) => ({ ...catalog, flows: { workspaceSignup: { publicDirectory } } });

test("publicDirectory em booleano não consulta os contratos", () => {
  check(signup(true));
  check(signup(false));
});

test("publicDirectory em objeto exige endpoints existentes", () => {
  check(signup(directory));
  check(signup({ ...directory, sellingSettingsEndpoint: "product-selling-settings" }));
  expect(() => check(signup({ ...directory, categoriesEndpoint: "cuisines" }))).toThrow("categoriesEndpoint");
  expect(() => check(signup({ ...directory, productsEndpoint: "items" }))).toThrow("productsEndpoint");
  expect(() => check(signup({ ...directory, sellingSettingsEndpoint: "prices" }))).toThrow("sellingSettingsEndpoint");
});
