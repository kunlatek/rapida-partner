import type { IProject } from "../interfaces/project.interface";

// O app do entregador (skeleton "courier") só existe com IProject.courier, e IProject.courier só vale nele.
export function assertCourierProject(project: IProject): void {
  const isCourier = project.skeleton === "courier";
  if (isCourier && !project.courier) throw new Error('skeleton "courier" exige IProject.courier (storeBaseUrl e webPush).');
  if (!isCourier && project.courier) throw new Error('IProject.courier só vale no skeleton "courier".');
  if (isCourier && project.store) throw new Error('skeleton "courier" não usa IProject.store: a loja é outro projeto.');
}

// O app do entregador declarado na loja (marketplace.courierApp) é avisado por webhook assinado: precisa de uma
// identidade de serviço, a própria (courierApp.serviceAuth) ou a da loja (marketplace.sellerServiceAuth).
export function assertCourierApp(project: IProject): void {
  for (const { environment, marketplace } of project.backend?.filter((backend) => backend.isActiveEnvironment) ?? []) {
    if (!marketplace?.courierApp) continue;
    if (!marketplace.courierApp.serviceAuth && !marketplace.sellerServiceAuth) {
      throw new Error(`marketplace.courierApp no ambiente ${environment} exige serviceAuth ou marketplace.sellerServiceAuth.`);
    }
  }
}
