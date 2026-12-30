import { expect, test } from "bun:test";
import type { IProject } from "../interfaces/project.interface";
import { assertProjectRoles } from "./project-roles-references";
import { DEFAULT_PROJECT_ROLES } from "./project-roles";

const check = (project: object) => assertProjectRoles(project as unknown as IProject);
const form = { componentType: "form", id: "OrderForm", contracts: [{ id: "OrderForm" }], reminders: [] as object[] };
const module = (extra: object = {}) => ({ id: "orders", components: [form], ...extra });
const project = (extra: object = {}) => ({ flows: { permission: true }, roles: DEFAULT_PROJECT_ROLES, modules: [module()], ...extra });

test("aceita o projeto sem papéis e o projeto com os papéis padrão", () => {
  check({});
  check({ flows: { permission: true }, modules: [module()] });
  check(project());
});

test("exige flows.permission", () => {
  expect(() => check(project({ flows: {} }))).toThrow("flows.permission");
});

test("recusa nome repetido ou vazio", () => {
  expect(() => check(project({ roles: [...DEFAULT_PROJECT_ROLES, { name: "editor", access: "read" }] }))).toThrow('repete o papel "editor"');
  expect(() => check(project({ roles: [...DEFAULT_PROJECT_ROLES, { name: " ", access: "read" }] }))).toThrow("sem name");
});

test("exige owner e user", () => {
  expect(() => check(project({ roles: DEFAULT_PROJECT_ROLES.filter((role) => role.name !== "owner") }))).toThrow('"owner"');
  expect(() => check(project({ roles: DEFAULT_PROJECT_ROLES.filter((role) => role.name !== "user") }))).toThrow('"user"');
  check(project({ roles: DEFAULT_PROJECT_ROLES.filter((role) => ["owner", "user"].includes(role.name)) }));
});

test("IModule.permissions.role aponta para papel declarado e exige roles", () => {
  const withPermission = (role: string) => project({ modules: [module({ permissions: [{ role, access: "read" }] })] });
  check(withPermission("editor"));
  expect(() => check(withPermission("auditor"))).toThrow('"auditor"');
  expect(() => check({ flows: { permission: true }, modules: [module({ permissions: [{ role: "editor", access: "read" }] })] })).toThrow("exige IProject.roles");
});

test("recordScope.bypassRoles aponta para papel declarado", () => {
  const scoped = (bypassRoles: string[]) => project({ modules: [module({ recordScope: { type: "creator", bypassRoles } })] });
  check(scoped(["manager"]));
  expect(() => check(scoped(["auditor"]))).toThrow("bypassRoles");
});

test("recipients.role de notificação e de lembrete aponta para papel declarado", () => {
  const notification = (role: string) => ({ id: "n1", recipients: { role } });
  check(project({ notifications: [notification("manager")] }));
  expect(() => check(project({ notifications: [notification("auditor")] }))).toThrow("notificação n1");
  const reminded = (role: string) => project({ modules: [module({ components: [{ ...form, reminders: [{ id: "r1", recipients: { role } }] }] })] });
  check(reminded("editor"));
  expect(() => check(reminded("auditor"))).toThrow("lembrete r1");
  check(project({ notifications: [{ id: "n2", recipients: "allUsers" }, { id: "n3", recipients: { field: "email" } }] }));
});

test("entities[].entity existe nos contratos do módulo, em kebab-case", () => {
  const entityPermission = (entity: string) =>
    project({ modules: [module({ permissions: [{ role: "user", access: "read", entities: [{ entity, access: "write" }] }] })] });
  check(entityPermission("order-form"));
  expect(() => check(entityPermission("OrderForm"))).toThrow("order-form");
  expect(() => check(entityPermission("invoice"))).toThrow('"invoice"');
});
