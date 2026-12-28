import type { IProject } from "../interfaces/project.interface";

// Pagamento antecipado com divisão por loja. Cada lado confere o que o seu projeto declara: a loja (marketplace.paymentSplit)
// e o backoffice do cadastro de empresas (flows.workspaceSignup.storePaymentAccount) ficam em projetos diferentes.
export function assertStorePaymentSplit(project: IProject): void {
  for (const backend of project.backend ?? []) {
    const { environment, isActiveEnvironment, marketplace } = backend;
    if (!isActiveEnvironment || !marketplace?.paymentSplit) continue;
    const field = `marketplace.paymentSplit no ambiente ${environment}`;
    if (!marketplace.multiStore) throw new Error(`${field} exige multiStore.`);
    if (!backend.asaas) throw new Error(`${field} exige as credenciais em backend.asaas.`);
    const providers = (marketplace.paymentGateways ?? []).map((gateway) => gateway.provider);
    if (!providers.includes("asaas")) throw new Error(`${field} exige o gateway "asaas" em paymentGateways.`);
    if (providers.includes("mercadoPago")) {
      throw new Error(`${field} não vale com o gateway "mercadoPago": ele usa um único token e não divide o pagamento entre as lojas.`);
    }
  }

  if (!project.flows?.workspaceSignup?.storePaymentAccount) return;
  const active = (project.backend ?? []).filter((backend) => backend.isActiveEnvironment);
  for (const { environment, asaas } of active) {
    if (!asaas) throw new Error(`flows.workspaceSignup.storePaymentAccount exige as credenciais em backend.asaas no ambiente ${environment}.`);
  }
}
