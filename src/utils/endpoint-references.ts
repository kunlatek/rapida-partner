import type { IList } from "../interfaces/list.interface";
import type { IProject } from "../interfaces/project.interface";
import { editDistance, toReadablePath, type IValidationDiagnostic } from "./validation-diagnostics";
import { allFields } from "./form-elements";

/**
 * Referências que o schema não confere e que só falham em runtime (404, coluna vazia):
 * - `endpoint-sem-produtor`: endpoint de lista ou de optionsApi sem contrato no projeto e fora dos endpoints de sistema;
 * - `coluna-sem-campo`: `listItems[].property` que nenhum form do mesmo endpoint declara;
 * - `e2e-modulo-inexistente`: `e2e.moduleId` que não está em `modules[]`.
 *
 * Sem `strict` os diagnósticos saem como aviso, para não quebrar o acervo; com `strict` viram erro.
 */

/**
 * Primeiro segmento dos controllers fixos que o rapida-code-generator gera além dos contratos do projeto
 * (levantado dos `@Controller(...)` em `src/**` do gerador, `rapida-code-generator` `bdeacade`).
 */
export const SYSTEM_ENDPOINT_ROOTS: ReadonlySet<string> = new Set([
  "addresses",
  "ai-agent-reminder-deliveries",
  "auth",
  "cash",
  "company-signup",
  "food99",
  "health",
  "ifood",
  "invitations",
  "marketplace",
  "monitoring",
  "notifications",
  "payment",
  "permissions",
  "platform",
  "portfolio",
  "profiles",
  "referral",
  "roles",
  "service-tabs",
  "store-courier",
  "store-orders",
  "table-ordering",
  "tasks",
  "team-invite",
  "uploads",
  "users",
  "wholesale",
  "whatsapp-flows",
  "workspaces",
]);

/** Campos que o backend gerado grava em todo registro, sem o form declarar. */
const RECORD_FIELDS: ReadonlySet<string> = new Set(["_id", "id", "createdAt", "updatedAt", "deletedAt", "createdBy", "updatedBy", "workspaceId"]);

const isObject = (value: unknown): value is Record<string, any> => typeof value === "object" && value !== null && !Array.isArray(value);

const encode = (segment: string | number): string => String(segment).replace(/~/g, "~0").replace(/\//g, "~1");

/** `"/api/movie-genres/?q=1"` → `["movie-genres"]`; parâmetros de rota (`:id`, `{id}`) são descartados. Undefined para URL externa. */
export const endpointSegments = (endpoint: unknown): string[] | undefined => {
  if (typeof endpoint !== "string") return undefined;
  const trimmed = endpoint.trim();
  if (trimmed === "" || /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return undefined;
  const path = trimmed
    .split(/[?#]/)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^api(\/|$)/, "");
  const segments = path.split("/").filter((segment) => segment !== "" && !segment.startsWith(":") && !segment.startsWith("{"));
  return segments.length > 0 ? segments : undefined;
};

const sameSegments = (a: string[], b: string[]): boolean => a.length === b.length && a.every((segment, index) => segment === b[index]);

const startsWithSegments = (full: string[], prefix: string[]): boolean => prefix.length <= full.length && prefix.every((segment, index) => segment === full[index]);

interface IContractSource {
  endpoint: string[];
  /** O form dono do contrato, o próprio nó (um form com vários contratos continua sendo um só). Undefined quando o dono não é um form, como o kanban. */
  form?: { elements: unknown[] | undefined };
  /** Só form e kanban geram backend (o kanban vira um form artificial no gerador); o contrato de uma lista só consome o endpoint. */
  producer: boolean;
}

// Todo contrato do projeto, inclusive os de flows (perfis) e os públicos; o form dono guarda os elementos.
const collectContracts = (project: IProject): IContractSource[] => {
  const sources: IContractSource[] = [];
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!isObject(node)) return;
    for (const key of ["contracts", "publicContracts"]) {
      const contracts = node[key];
      if (!Array.isArray(contracts)) continue;
      for (const contract of contracts) {
        const segments = endpointSegments(isObject(contract) ? contract.endpoint : undefined);
        if (segments) {
          sources.push({
            endpoint: segments,
            form: node.componentType === "form" ? (node as { elements: unknown[] | undefined }) : undefined,
            producer: node.componentType === "form" || node.componentType === "kanban",
          });
        }
      }
    }
    Object.values(node).forEach(visit);
  };
  visit(project);
  return sources;
};

interface IUsage {
  pointer: string;
  endpoint: string;
  kind: "dataSource" | "optionsApi";
}

// Endpoint de lista (`dataSource`) e de busca de opções (`optionsApi`, `optionsApiWithConditions`) em qualquer ponto do projeto.
const collectUsages = (project: IProject): IUsage[] => {
  const usages: IUsage[] = [];
  const visitApi = (api: unknown, pointer: string, kind: IUsage["kind"]): void => {
    if (!isObject(api) || api.isNotKunlatekResponse === true || typeof api.endpoint !== "string") return;
    usages.push({ pointer: pointer + "/endpoint", endpoint: api.endpoint, kind });
  };
  const visit = (node: unknown, pointer: string): void => {
    if (Array.isArray(node)) {
      node.forEach((item, index) => visit(item, pointer + "/" + index));
      return;
    }
    if (!isObject(node)) return;
    if (node.componentType === "list") visitApi(node.dataSource, pointer + "/dataSource", "dataSource");
    visitApi(node.optionsApi, pointer + "/optionsApi", "optionsApi");
    if (Array.isArray(node.optionsApiWithConditions)) {
      node.optionsApiWithConditions.forEach((api: unknown, index: number) => visitApi(api, pointer + "/optionsApiWithConditions/" + index, "optionsApi"));
    }
    for (const [key, value] of Object.entries(node)) visit(value, pointer + "/" + encode(key));
  };
  visit(project.modules, "/modules");
  const flows = (project as unknown as { flows?: unknown }).flows;
  if (flows !== undefined) visit(flows, "/flows");
  return usages;
};

const closestName = (name: string, candidates: string[]): string | undefined => {
  let best: string | undefined;
  let bestDistance = Infinity;
  for (const candidate of candidates) {
    const distance = editDistance(name.toLowerCase(), candidate.toLowerCase());
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  if (best === undefined) return undefined;
  return bestDistance <= Math.max(1, Math.floor(Math.max(name.length, best.length) / 3)) ? best : undefined;
};

const diagnostic = (
  severity: IValidationDiagnostic["severity"],
  code: string,
  pointer: string,
  project: IProject,
  message: string,
  suggestion?: string,
): IValidationDiagnostic => {
  const result: IValidationDiagnostic = { severity, code, path: pointer, readablePath: toReadablePath(pointer, project), message };
  if (suggestion !== undefined) result.suggestion = suggestion;
  return result;
};

// Um contrato que contém o endpoint citado ("/rapida-project-modules" para "/project-modules") vale antes da distância de edição.
const suggestEndpoint = (used: string, names: string[]): string | undefined =>
  names.find((name) => name.endsWith(used.slice(1)) || used.endsWith(name.slice(1))) ?? closestName(used, names);

const endpointDiagnostics = (project: IProject, severity: IValidationDiagnostic["severity"], contracts: IContractSource[]): IValidationDiagnostic[] => {
  const produced = contracts.filter((contract) => contract.producer).map((contract) => contract.endpoint);
  const names = produced.map((segments) => "/" + segments.join("/"));
  const results: IValidationDiagnostic[] = [];
  for (const usage of collectUsages(project)) {
    const segments = endpointSegments(usage.endpoint);
    if (!segments) continue;
    if (SYSTEM_ENDPOINT_ROOTS.has(segments[0])) continue;
    if (produced.some((endpoint) => startsWithSegments(segments, endpoint))) continue;
    const where = usage.kind === "dataSource" ? "dataSource.endpoint da lista" : "optionsApi.endpoint";
    results.push(
      diagnostic(
        severity,
        "endpoint-sem-produtor",
        usage.pointer,
        project,
        `${where} cita "${usage.endpoint}", que nenhum contrato do projeto produz nem é endpoint de sistema do gerador.`,
        suggestEndpoint("/" + segments.join("/"), names),
      ),
    );
  }
  return results;
};

// Texto de todo código complementar de backend do projeto: uma coluna que ele cita pode ser calculada no servidor.
const backendCodeOf = (project: IProject): string => {
  const chunks: string[] = [];
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!isObject(node)) return;
    for (const [key, value] of Object.entries(node)) {
      if (key === "backendComplementaryCode" && isObject(value) && Array.isArray(value.code)) {
        for (const item of value.code) if (isObject(item) && typeof item.code === "string") chunks.push(item.code);
      } else visit(value);
    }
  };
  visit(project);
  return chunks.join("\n");
};

const mentions = (code: string, name: string): boolean => new RegExp("(^|[^A-Za-z0-9_$])" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^A-Za-z0-9_$]|$)").test(code);

// Relação populada: "musicGenre.name" lê o autocomplete "musicGenreId"; o plural ("composers" de "composerId") também vale.
const isPopulatedRelation = (segment: string, known: string[]): boolean =>
  known.some((name) => {
    const base = name.replace(/Ids?$/, "");
    return base !== name && [base, base + "s", base + "es"].some((candidate) => candidate.toLowerCase() === segment.toLowerCase());
  });

const columnDiagnostics = (project: IProject, severity: IValidationDiagnostic["severity"], contracts: IContractSource[]): IValidationDiagnostic[] => {
  const results: IValidationDiagnostic[] = [];
  (project.modules ?? []).forEach((module, moduleIndex) => {
    module.components.forEach((component, componentIndex) => {
      if (component.componentType !== "list") return;
      const list = component as IList;
      const segments = endpointSegments(list.dataSource?.endpoint);
      if (!segments || list.dataSource?.isNotKunlatekResponse === true) return;
      const producers = contracts.filter((contract) => contract.form && sameSegments(contract.endpoint, segments));
      if (producers.length === 0) return;
      const fieldSets = producers.map((producer) => new Set(allFields(producer.form?.elements).flatMap((field) => (field.name ? [field.name] : []))));
      const known = [...new Set(fieldSets.flatMap((set) => [...set]))];
      // Vários forms no mesmo endpoint: a coluna pode vir de qualquer um, então o caso é ambíguo e só avisa.
      const ambiguous = new Set(producers.map((producer) => producer.form)).size > 1;
      const code = backendCodeOf(project);
      list.listItems?.forEach((item, itemIndex) => {
        const first = typeof item.property === "string" ? item.property.split(".")[0] : "";
        if (first === "" || RECORD_FIELDS.has(first) || fieldSets.some((set) => set.has(first))) return;
        if (item.property?.includes(".") && isPopulatedRelation(first, known)) return;
        // Coluna que o código complementar do backend cita pode ser calculada no servidor: só avisa.
        const computed = mentions(code, first);
        const pointer = `/modules/${moduleIndex}/components/${componentIndex}/listItems/${itemIndex}/property`;
        results.push(
          diagnostic(
            ambiguous || computed ? "warning" : severity,
            "coluna-sem-campo",
            pointer,
            project,
            `${list.id}: a coluna "${item.property}" não existe em nenhum form do endpoint "/${segments.join("/")}"` +
              (ambiguous ? " (vários forms no mesmo endpoint; confira à mão)." : computed ? " (o código complementar do backend a cita; pode ser calculada no servidor)." : "."),
            known.length ? closestName(first, known) : undefined,
          ),
        );
      });
    });
  });
  return results;
};

const e2eDiagnostics = (project: IProject, severity: IValidationDiagnostic["severity"]): IValidationDiagnostic[] => {
  const moduleId = project.e2e?.moduleId;
  if (moduleId === undefined) return [];
  const ids = (project.modules ?? []).map((module) => module.id);
  if (ids.includes(moduleId)) return [];
  return [diagnostic(severity, "e2e-modulo-inexistente", "/e2e/moduleId", project, `e2e.moduleId "${moduleId}" não existe em modules[].`, closestName(moduleId, ids))];
};

export const checkEndpointReferences = (project: IProject, strict = false): IValidationDiagnostic[] => {
  const severity: IValidationDiagnostic["severity"] = strict ? "error" : "warning";
  const contracts = collectContracts(project);
  return [...endpointDiagnostics(project, severity, contracts), ...columnDiagnostics(project, severity, contracts), ...e2eDiagnostics(project, severity)];
};
