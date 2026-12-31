import { expect, test } from "bun:test";
import { assertPlanAddOns, assertWorkspaceAdministrator } from "./workspace-signup-references";

const admin = { id: "admin", issuer: "issuer", audience: "api", jwksUri: "https://example.com/jwks" };
const dev = { environment: "dev", isActiveEnvironment: true, trustedCallers: [admin] };
const demo = { environment: "demo", isActiveEnvironment: true };

test("sem administração, não exige backend nem trustedCallers", () => {
  expect(() => assertWorkspaceAdministrator(undefined)).not.toThrow();
});

test("exige o id declarado em cada backend ativo", () => {
  expect(() => assertWorkspaceAdministrator("admin", [dev, { ...demo, isActiveEnvironment: false }])).not.toThrow();
  expect(() => assertWorkspaceAdministrator("admin")).toThrow("backend ativo");
  expect(() => assertWorkspaceAdministrator("issuer", [dev])).toThrow("trustedCaller");
  expect(() => assertWorkspaceAdministrator("admin", [dev, demo])).toThrow("ambiente demo");
  expect(() => assertWorkspaceAdministrator("admin", [{ ...dev, isActiveEnvironment: false }, demo])).toThrow("ambiente demo");
});

test("recusa chave de adicional repetida no plano", () => {
  expect(() => assertPlanAddOns(undefined)).not.toThrow();
  expect(() => assertPlanAddOns([{ key: "totem" }, { key: "outro" }])).not.toThrow();
  expect(() => assertPlanAddOns([{ key: "totem" }, { key: "totem" }])).toThrow('repete a chave "totem"');
});
