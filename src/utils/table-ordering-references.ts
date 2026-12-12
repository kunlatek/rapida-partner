import type { IProject } from "../interfaces/project.interface";
import { formEntitiesOf } from "./entities";

export function assertTableOrdering(project: IProject): void {
  const active = project.backend?.filter((backend) => backend.isActiveEnvironment) ?? [];
  for (const { environment, marketplace } of active) {
    if (!marketplace?.tableOrdering) continue;
    const field = `marketplace.tableOrdering no ambiente ${environment}`;
    if (!marketplace.sellerServiceAuth) throw new Error(`${field} exige sellerServiceAuth.`);
    if (!marketplace.multiStore && !marketplace.sellerWorkspaceId?.trim()) {
      throw new Error(`${field} exige sellerWorkspaceId ou multiStore.`);
    }
  }

  if (!project.modules?.some((module) => module.cashShift?.tableOrdering)) return;
  const field = "cashShift.tableOrdering";
  if (!active.length) throw new Error(`${field} exige um backend ativo.`);
  for (const backend of active) {
    if (!backend.trustedCallers?.length) {
      throw new Error(`${field} exige trustedCallers no ambiente ${backend.environment}.`);
    }
  }

  // A comanda usa o quadro de pedidos e as entidades do balcão (storeCounterSetupOf).
  if (!project.flows?.authentication || !project.flows.permission) {
    throw new Error(`${field} exige flows.authentication e flows.permission.`);
  }
  const board = project.modules.find((module) => module.storeOrdersBoard);
  if (!board?.components.some((component) => component.componentType === "form")) {
    throw new Error(`${field} exige storeOrdersBoard com formulário de pedidos.`);
  }
  const endpoints = new Set(formEntitiesOf(project).map((entity) => entity.endpoint));
  for (const endpoint of ["products", "stock-outs", "product-selling-settings"]) {
    if (!endpoints.has(endpoint)) throw new Error(`${field} exige o formulário /${endpoint} para a comanda.`);
  }
}
