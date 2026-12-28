import type { IProject } from "../interfaces/project.interface";

// O app do entregador (skeleton "courier") só existe com IProject.courier, e IProject.courier só vale nele.
export function assertCourierProject(project: IProject): void {
  const isCourier = project.skeleton === "courier";
  if (isCourier && !project.courier) throw new Error('skeleton "courier" exige IProject.courier (storeBaseUrl e webPush).');
  if (!isCourier && project.courier) throw new Error('IProject.courier só vale no skeleton "courier".');
  if (isCourier && project.store) throw new Error('skeleton "courier" não usa IProject.store: a loja é outro projeto.');
}
