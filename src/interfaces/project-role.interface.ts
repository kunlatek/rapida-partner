import type { TTranslatable } from "./translatable.interface";

/** Ações que o backend gerado controla por entidade. */
export type TRoleAction = "findAll" | "findOne" | "create" | "update" | "delete";

/**
 * Acesso de um papel a uma entidade ou a um módulo de sistema.
 *
 * - "all": gerenciar tudo (ação `manage`).
 * - "write": as cinco ações (`findAll`, `findOne`, `create`, `update`, `delete`).
 * - "read": só `findAll` e `findOne`.
 * - "none": nenhuma ação.
 * - lista de ações: exatamente as ações da lista.
 */
export type TRoleAccess = "all" | "write" | "read" | "none" | TRoleAction[];

/**
 * Papel do projeto (IProject.roles). Exige flows.permission.
 *
 * O declarado manda: na subida, o backend sobrescreve o papel de mesmo `name`
 * em todos os workspaces, inclusive nos que já existem. Papéis criados na tela
 * de papéis e não declarados continuam existindo, e as atribuições de papel
 * aos usuários não mudam.
 */
export interface IProjectRole {
  /** Chave estável do papel (ex.: "owner"). É o que `bypassRoles`, `recipients.role` e `IModule.permissions[].role` citam. */
  name: string;
  /** Nome legível, lido pelo documento funcional e pela tela de papéis. */
  label?: TTranslatable;
  /** O que o papel pode fazer, em linguagem de negócio. */
  description?: TTranslatable;
  /** Verdadeiro: o usuário que cria o workspace recebe este papel. */
  assignToCreator?: boolean;
  /** Acesso padrão às entidades dos módulos do projeto. */
  access: TRoleAccess;
  /**
   * Acesso aos módulos de sistema e de operação, pela chave (ex.: `roles`,
   * `users`, `workspaces`, `invitations`, `profiles`, `permissions`, `cash`,
   * `service-tabs`). Chave ausente: vale `access`. "all" em `access` também
   * dá o módulo `all`.
   */
  systemAccess?: Record<string, TRoleAccess>;
}

/** Acesso de um papel a uma entidade de um módulo (exceção dentro de IModulePermission). */
export interface IModuleEntityPermission {
  /** Chave da entidade em kebab-case (id do primeiro contrato do form ou kanban do módulo). */
  entity: string;
  access: TRoleAccess;
}

/**
 * Ajuste de acesso de um papel nas entidades de um módulo (IModule.permissions).
 * `access` vale para todas as entidades do módulo; `entities` abre exceções.
 */
export interface IModulePermission {
  /** Nome de um papel declarado em IProject.roles. */
  role: string;
  access: TRoleAccess;
  entities?: IModuleEntityPermission[];
}
