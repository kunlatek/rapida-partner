import { expect, test } from "bun:test";
import { DEFAULT_PROJECT_ROLES } from "./project-roles";

// Tabela de "Realidade" da issue rapida-partner#127 (default-role-creator do gerador): quatro papéis por workspace.
//   owner: manage em tudo, mais o módulo "all". Dado ao criador.
//   user: findAll/findOne, exceto nos módulos de operação cash e service-tabs, que recebem todas as ações. Dado ao criador.
//   editor: as cinco ações em tudo, exceto roles e workspaces, só leitura. Dado ao criador.
//   manager: igual ao user, mas não é dado ao criador.
const REALITY: unknown = [
  { name: "owner", assignToCreator: true, access: "all", systemAccess: undefined },
  { name: "user", assignToCreator: true, access: "read", systemAccess: { cash: "write", "service-tabs": "write" } },
  { name: "editor", assignToCreator: true, access: "write", systemAccess: { roles: "read", workspaces: "read" } },
  { name: "manager", assignToCreator: false, access: "read", systemAccess: { cash: "write", "service-tabs": "write" } },
];

test("DEFAULT_PROJECT_ROLES reproduz os quatro papéis de hoje, na ordem, com quem é dado ao criador", () => {
  const actual: unknown = DEFAULT_PROJECT_ROLES.map(({ name, assignToCreator, access, systemAccess }) => ({ name, assignToCreator, access, systemAccess }));
  expect(actual).toEqual(REALITY);
});

test("DEFAULT_PROJECT_ROLES traz rótulo e descrição nos três idiomas", () => {
  for (const role of DEFAULT_PROJECT_ROLES) {
    for (const text of [role.label, role.description]) {
      expect(typeof text).toBe("object");
      expect(Object.keys(text as object).sort()).toEqual(["en-US", "es-ES", "pt-BR"]);
    }
  }
});
