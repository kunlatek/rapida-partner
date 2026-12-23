import type { IProject } from "../interfaces/project.interface";
import { formEntitiesOf, normalizeEndpoint } from "./entities";

export function assertStoreDirectory(project: IProject): void {
  for (const { environment, isActiveEnvironment, marketplace } of project.backend ?? []) {
    if (!isActiveEnvironment || !marketplace?.directory) continue;
    const field = `marketplace.directory no ambiente ${environment}`;
    if (!marketplace.multiStore) throw new Error(`${field} exige multiStore.`);
    if (marketplace.defaultStoreSlug) throw new Error(`${field} não vale com defaultStoreSlug.`);
  }

  const directory = project.flows?.workspaceSignup?.publicDirectory;
  if (!directory || typeof directory !== "object") return;
  const endpoints = new Set(formEntitiesOf(project).map((entity) => entity.endpoint));
  const declared: [string, string | undefined][] = [
    ["categoriesEndpoint", directory.categoriesEndpoint],
    ["productsEndpoint", directory.productsEndpoint],
    ["sellingSettingsEndpoint", directory.sellingSettingsEndpoint],
  ];
  for (const [key, endpoint] of declared) {
    if (endpoint === undefined) continue;
    if (!endpoints.has(normalizeEndpoint(endpoint))) {
      throw new Error(`flows.workspaceSignup.publicDirectory.${key} "${endpoint}" não existe em nenhum contrato do projeto.`);
    }
  }
}
