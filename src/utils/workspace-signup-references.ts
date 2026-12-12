import type { IBackend } from "../interfaces/project-backend.interface";

export function assertWorkspaceAdministrator(
  callerId: string | undefined,
  backends: Pick<IBackend, "environment" | "isActiveEnvironment" | "trustedCallers">[] = [],
): void {
  if (callerId === undefined) return;

  const active = backends.filter((backend) => backend.isActiveEnvironment);
  const field = "flows.workspaceSignup.administration.callerId";
  if (!active.length) throw new Error(`${field} exige um backend ativo.`);
  for (const backend of active) {
    if (!backend.trustedCallers?.some((caller) => caller.id === callerId)) {
      throw new Error(`${field} deve corresponder a um trustedCaller do ambiente ${backend.environment}.`);
    }
  }
}
