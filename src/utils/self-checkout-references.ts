import type { IProject } from "../interfaces/project.interface";
import { formEntitiesOf } from "./entities";

export function assertSelfCheckout(project: IProject): void {
  const declared = project.modules?.filter((module) => module.selfCheckout) ?? [];
  if (!declared.length) return;
  if (declared.length > 1) throw new Error("selfCheckout só pode ser declarado em um módulo.");

  if (!project.flows?.authentication || !project.flows.permission) {
    throw new Error("selfCheckout exige flows.authentication e flows.permission.");
  }
  // A venda do totem usa o quadro de pedidos e as entidades do balcão.
  const board = project.modules?.find((module) => module.storeOrdersBoard);
  if (!board?.components.some((component) => component.componentType === "form")) {
    throw new Error("selfCheckout exige storeOrdersBoard com formulário de pedidos.");
  }
  const endpoints = new Set(formEntitiesOf(project).map((entity) => entity.endpoint));
  for (const endpoint of ["products", "stock-outs", "product-selling-settings"]) {
    if (!endpoints.has(endpoint)) throw new Error(`selfCheckout exige o formulário /${endpoint}.`);
  }

  const addOn = declared[0].selfCheckout?.addOn;
  if (addOn !== undefined && !project.flows.workspaceSignup?.plan.addOns?.some(({ key }) => key === addOn)) {
    throw new Error(`selfCheckout.addOn "${addOn}" não existe em flows.workspaceSignup.plan.addOns.`);
  }
}
