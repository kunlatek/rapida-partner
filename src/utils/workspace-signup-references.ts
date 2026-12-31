import type { IBackend } from "../interfaces/project-backend.interface";
import type { IPlanAddOn } from "../interfaces/workspace-signup.interface";

export function assertWorkspaceAdministrator(
  callerId: string | undefined,
  backends: Pick<IBackend, "environment" | "isActiveEnvironment" | "trustedCallers">[] = [],
  field = "flows.workspaceSignup.administration.callerId",
): void {
  if (callerId === undefined) return;

  const active = backends.filter((backend) => backend.isActiveEnvironment);
  if (!active.length) throw new Error(`${field} exige um backend ativo.`);
  for (const backend of active) {
    if (!backend.trustedCallers?.some((caller) => caller.id === callerId)) {
      throw new Error(`${field} deve corresponder a um trustedCaller do ambiente ${backend.environment}.`);
    }
  }
}

// O schema não garante unicidade por propriedade, e chave repetida cobraria o mesmo adicional duas vezes.
export function assertPlanAddOns(addOns: Pick<IPlanAddOn, "key">[] = []): void {
  const seen = new Set<string>();
  for (const { key } of addOns) {
    if (seen.has(key)) throw new Error(`flows.workspaceSignup.plan.addOns repete a chave "${key}".`);
    seen.add(key);
  }
}
