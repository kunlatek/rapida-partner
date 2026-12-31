import type { IProjectRole } from "../interfaces/project-role.interface";

// Os quatro papéis que o backend gerado cria hoje em cada workspace (default-role-creator do rapida-code-generator).
// Projetos com flows.permission declaram esta lista em IProject.roles (ou parte dela) para o documento funcional
// mostrar quem pode o quê e para o IProject mandar nos papéis.
export const DEFAULT_PROJECT_ROLES: IProjectRole[] = [
  {
    name: "owner",
    label: { "pt-BR": "Dono", "en-US": "Owner", "es-ES": "Dueño" },
    description: {
      "pt-BR": "Gerencia tudo no workspace, inclusive papéis, usuários e convites.",
      "en-US": "Manages everything in the workspace, including roles, users and invitations.",
      "es-ES": "Gestiona todo en el workspace, incluidos roles, usuarios e invitaciones.",
    },
    assignToCreator: true,
    access: "all",
  },
  {
    name: "user",
    label: { "pt-BR": "Usuário", "en-US": "User", "es-ES": "Usuario" },
    description: {
      "pt-BR": "Consulta os registros e opera o caixa e as comandas.",
      "en-US": "Views the records and operates the cash register and tabs.",
      "es-ES": "Consulta los registros y opera la caja y las comandas.",
    },
    assignToCreator: true,
    access: "read",
    systemAccess: { cash: "write", "service-tabs": "write" },
  },
  {
    name: "editor",
    label: { "pt-BR": "Editor", "en-US": "Editor", "es-ES": "Editor" },
    description: {
      "pt-BR": "Consulta, cria, altera e exclui os registros. Papéis e workspaces, só consulta.",
      "en-US": "Views, creates, changes and deletes records. Roles and workspaces, view only.",
      "es-ES": "Consulta, crea, modifica y elimina registros. Roles y workspaces, solo consulta.",
    },
    assignToCreator: true,
    access: "write",
    systemAccess: { roles: "read", workspaces: "read" },
  },
  {
    name: "manager",
    label: { "pt-BR": "Gerente", "en-US": "Manager", "es-ES": "Gerente" },
    description: {
      "pt-BR": "Consulta os registros, opera o caixa e aprova sangria e suprimento acima do limite. Atribuído por usuário.",
      "en-US": "Views the records, operates the cash register and approves withdrawals and deposits above the limit. Assigned per user.",
      "es-ES": "Consulta los registros, opera la caja y aprueba retiros y aportes por encima del límite. Se asigna por usuario.",
    },
    assignToCreator: false,
    access: "read",
    systemAccess: { cash: "write", "service-tabs": "write" },
  },
];

// Papéis que o runtime protege (não se apagam nem se renomeiam na API de papéis): precisam estar declarados.
export const REQUIRED_PROJECT_ROLE_NAMES: readonly string[] = ["owner", "user"];
