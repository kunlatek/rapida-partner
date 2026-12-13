import type { TMonetization } from "../interfaces/monetization.interface";
import { expect, test } from "bun:test";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import type { IProject } from "../interfaces/project.interface";
import project from "./project.schema.json";
import administration from "./saas-administration.ref.json";
import monetization from "./monetization.ref.json";
import translatable from "./translatable.ref.json";
import serviceAuth from "./seller-service-auth.ref.json";

const ajv = new Ajv();
addFormats(ajv);
ajv.addSchema([translatable, serviceAuth, monetization, administration]);
const validate = ajv.compile(project.properties.saasAdministration);

const product = {
  id: "gustumo",
  title: "Gustumo",
  apiBaseUrl: "http://localhost:3000/api/v1",
  serviceAuth: { issuer: "admin", audience: "gustumo", privateKey: "fixture" },
};
const valid = {
  products: [
    product,
    {
      ...product,
      id: "second",
      title: { "pt-BR": "Segundo" },
      serviceAuth: { ...product.serviceAuth, audience: "second", keyId: "key-2" },
    },
  ],
  billingIssuer: { cnpj: "01234567890123" },
} satisfies NonNullable<IProject["saasAdministration"]>;

test("aceita vários produtos com título traduzível e keyId opcional", () => {
  expect(validate(valid)).toBe(true);
});

test("exige produtos, autenticação completa, URL HTTP(S) e emissor da mensalidade", () => {
  for (const invalid of [
    { products: valid.products },
    { ...valid, billingIssuer: { cnpj: "123" } },
    { ...valid, products: [] },
    { ...valid, products: [{ ...product, serviceAuth: { issuer: "admin", audience: "api" } }] },
    { ...valid, products: [{ ...product, apiBaseUrl: "relative/path" }] },
  ]) {
    expect(validate(invalid)).toBe(false);
  }
});

const validateProduct = ajv.compile(project.properties.monetization);
const administrationAccess = { callerId: "admin" };
const validateAdmin = (capabilities: unknown): boolean =>
  validate({ ...valid, products: [{ ...product, monetization: capabilities }] });

test("assinatura, comissão e híbrido nos dois níveis", () => {
  for (const capabilities of [
    { models: ["subscription"] },
    { models: ["commission"], settlementMethods: ["monthlyInvoice"] },
    { models: ["commission"], settlementMethods: ["split"] },
    { models: ["commission", "subscription"], settlementMethods: ["monthlyInvoice", "split"] },
    { models: ["subscription", "commission"], settlementMethods: ["split", "monthlyInvoice"] },
  ] satisfies TMonetization[]) {
    expect(validateProduct({ ...capabilities, administration: administrationAccess })).toBe(true);
    expect(validateAdmin(capabilities)).toBe(true);
    expect(validateProduct(capabilities)).toBe(false);
    expect(validateAdmin({ ...capabilities, administration: administrationAccess })).toBe(false);
  }
});

test("rejeita capacidades inválidas ou condições comerciais na DSL", () => {
  for (const capabilities of [
    {}, { models: [] }, { models: ["unknown"] }, { models: ["subscription", "subscription"] },
    { models: ["subscription"], settlementMethods: ["split"] },
    { models: ["commission"] }, { models: ["subscription", "commission"] },
    { models: ["commission"], settlementMethods: [] },
    { models: ["commission"], settlementMethods: ["pix"] },
    { models: ["commission"], settlementMethods: ["split", "split"] },
    { models: ["commission"], settlementMethods: ["split"], rate: 5 },
  ]) {
    expect(validateProduct({ ...capabilities, administration: administrationAccess })).toBe(false);
    expect(validateAdmin(capabilities)).toBe(false);
  }
  expect(validateProduct({ models: ["subscription"], administration: { callerId: " " } })).toBe(false);
});
