import { expect, test } from "bun:test";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import type { IProject } from "../interfaces/project.interface";
import { assertWorkspaceAdministrator } from "../utils/workspace-signup-references";
import project from "./project.schema.json";
import administration from "./saas-administration.ref.json";
import portfolio from "./saas-portfolio.ref.json";
import serviceAuth from "./seller-service-auth.ref.json";
import monetization from "./monetization.ref.json";
import translatable from "./translatable.ref.json";

const ajv = new Ajv();
addFormats(ajv);
ajv.addSchema([translatable, serviceAuth, monetization, administration, portfolio]);
const validatePortfolio = ajv.compile(project.properties.saasPortfolio);
const validateAdministration = ajv.compile(project.properties.saasAdministration);

const connection = {
  id: "gustumo-admin",
  title: "Gustumo Admin",
  apiBaseUrl: "http://localhost:3002/api/v1",
  serviceAuth: { issuer: "kunlatek", audience: "gustumo-admin", privateKey: "fixture" },
};
const valid = { administrations: [connection] } satisfies NonNullable<IProject["saasPortfolio"]>;
const admin = { products: [connection], billingIssuer: { cnpj: "01234567890123" } };

test("N3 declara os administrativos com autenticação completa", () => {
  expect(validatePortfolio(valid)).toBe(true);
  for (const invalid of [
    {},
    { administrations: [] },
    { administrations: [{ ...connection, serviceAuth: { issuer: "a", audience: "b" } }] },
    { administrations: [{ ...connection, apiBaseUrl: "relative/path" }] },
    { administrations: [{ ...connection, monetization: { models: ["subscription"] } }] },
  ]) {
    expect(validatePortfolio(invalid)).toBe(false);
  }
});

test("N2 libera o mínimo ou agregados por modelo", () => {
  for (const access of [
    { callerId: "portfolio" },
    { callerId: "portfolio", shares: [] },
    { callerId: "portfolio", shares: ["subscribers", "subscriptionRevenue"] },
    { callerId: "portfolio", shares: ["commission"] },
    { callerId: "portfolio", shares: ["subscribers", "subscriptionRevenue", "commission"] },
  ]) {
    expect(validateAdministration({ ...admin, portfolio: access })).toBe(true);
  }
  for (const access of [
    {},
    { callerId: " " },
    { callerId: "portfolio", shares: ["revenue"] },
    { callerId: "portfolio", shares: ["commission", "commission"] },
  ]) {
    expect(validateAdministration({ ...admin, portfolio: access })).toBe(false);
  }
});

test("o chamador do portfólio precisa ser um trustedCaller do backend ativo", () => {
  const caller = { id: "portfolio", issuer: "kunlatek", audience: "gustumo-admin", jwksUri: "http://localhost/jwks" };
  const backend = { environment: "dev" as const, isActiveEnvironment: true, trustedCallers: [caller] };
  const field = "saasAdministration.portfolio.callerId";
  expect(() => assertWorkspaceAdministrator("portfolio", [backend], field)).not.toThrow();
  expect(() => assertWorkspaceAdministrator("other", [backend], field)).toThrow(field);
});
