import { expect, test } from "bun:test";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import type { IProject } from "../interfaces/project.interface";
import project from "./project.schema.json";
import administration from "./saas-administration.ref.json";
import translatable from "./translatable.ref.json";

const ajv = new Ajv();
addFormats(ajv);
ajv.addSchema([translatable, administration]);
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
    { ...valid, portfolio: { callerId: "future" } },
  ]) {
    expect(validate(invalid)).toBe(false);
  }
});
