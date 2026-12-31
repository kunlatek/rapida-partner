import type { IComponent, IModule, IProject } from "../interfaces/project.interface";
import { kebab } from "./entities";
import { REQUIRED_PROJECT_ROLE_NAMES } from "./project-roles";

type TReminderOwner = { reminders?: { id: string; recipients: unknown }[] };

const recipientRole = (recipients: unknown): string | undefined => {
  if (recipients && typeof recipients === "object" && "role" in recipients) return String((recipients as { role: unknown }).role);
  return undefined;
};

// Chaves das entidades que o backend gera para o módulo: um form ou kanban gera uma entidade, pelo id do primeiro contrato.
const moduleEntityKeys = (module: IModule): string[] =>
  module.components.flatMap((component: IComponent): string[] => {
    if (component.componentType !== "form" && component.componentType !== "kanban") return [];
    const source = component as unknown as { id?: string; contracts?: { id?: string }[] };
    return [kebab(source.contracts?.[0]?.id || source.id || "Unnamed")];
  });

// IProject.roles: papéis declarados pelo projeto. Só confere quando há papéis ou permissões por módulo declarados.
export function assertProjectRoles(project: IProject): void {
  const modules = project.modules ?? [];
  const modulesWithPermissions = modules.filter((module) => (module.permissions ?? []).length > 0);
  if (!project.roles) {
    if (modulesWithPermissions.length > 0) {
      throw new Error(`IModule.permissions (módulo ${modulesWithPermissions[0].id}) exige IProject.roles.`);
    }
    return;
  }

  if (!project.flows?.permission) throw new Error("IProject.roles exige flows.permission.");

  const names = new Set<string>();
  for (const role of project.roles) {
    if (!role.name?.trim()) throw new Error("IProject.roles tem um papel sem name.");
    if (names.has(role.name)) throw new Error(`IProject.roles repete o papel "${role.name}": os nomes devem ser únicos.`);
    names.add(role.name);
  }
  for (const required of REQUIRED_PROJECT_ROLE_NAMES) {
    if (!names.has(required)) throw new Error(`IProject.roles deve declarar o papel "${required}": o backend gerado o protege.`);
  }
  const declared = (): string => [...names].join(", ");

  const assertRole = (role: string, where: string): void => {
    if (!names.has(role)) throw new Error(`${where} aponta para o papel "${role}", que não está em IProject.roles (declarados: ${declared()}).`);
  };

  for (const module of modules) {
    for (const bypassRole of module.recordScope?.bypassRoles ?? []) assertRole(bypassRole, `recordScope.bypassRoles do módulo ${module.id}`);

    const entityKeys = new Set<string>(moduleEntityKeys(module));
    for (const permission of module.permissions ?? []) {
      assertRole(permission.role, `IModule.permissions do módulo ${module.id}`);
      for (const { entity } of permission.entities ?? []) {
        if (!entityKeys.has(entity)) {
          throw new Error(
            `IModule.permissions do módulo ${module.id} cita a entidade "${entity}", que não existe nos contratos do módulo (entidades: ${[...entityKeys].join(", ") || "nenhuma"}).`,
          );
        }
      }
    }

    for (const component of module.components) {
      for (const reminder of (component as TReminderOwner).reminders ?? []) {
        const role = recipientRole(reminder.recipients);
        if (role !== undefined) assertRole(role, `recipients.role do lembrete ${reminder.id} (módulo ${module.id})`);
      }
    }
  }

  for (const notification of project.notifications ?? []) {
    const role = recipientRole(notification.recipients);
    if (role !== undefined) assertRole(role, `recipients.role da notificação ${notification.id}`);
  }
}
