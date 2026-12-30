import type { IProject } from "../interfaces/project.interface";

// Matriz de suporte: o que o rapida-code-generator entrega de cada tecnologia e variante que o contrato aceita.
// É a fonte única dos avisos da montagem (checkSupportMatrix) e do que o gerador e o formulário de cadastro de
// projetos podem consultar. Fica em src/utils (e não em src/constants) porque src/constants não vai no pacote npm.
//
// - supported: o gerador entrega por completo.
// - experimental: o gerador entrega em parte; a montagem avisa e segue.
// - inProgress: o gerador está implementando; vale sem aviso.
// Valores que o gerador não implementa não estão no contrato (nem no tipo, nem no schema).

export interface IExperimentalValue {
  value: string;
  // O que o gerador não entrega neste valor. Entra no aviso da montagem.
  reason: string;
}

export interface ISupportEntry {
  supported: string[];
  experimental: IExperimentalValue[];
  inProgress: string[];
}

export type TSupportField =
  | "frontend.framework"
  | "frontend.uiKit"
  | "backend.framework"
  | "backend.database.provider"
  | "backend.storage.provider"
  | "backend.paymentGateways.provider"
  | "complementaryCode.backend.framework"
  | "complementaryCode.frontend.framework"
  | "e2e.framework"
  | "project.skeleton"
  | "aiAgentConfig.infrastructure.messengers"
  | "deepseekIntegration.service"
  | "openaiIntegration.service"
  | "mongodbIntegration.service";

export const supportMatrix: Record<TSupportField, ISupportEntry> = {
  "frontend.framework": {
    supported: ["angular"],
    experimental: [
      {
        value: "reactnative",
        reason:
          "o gerador entrega só form, list/dataTable e os fluxos de autenticação, perfil, permissão, convite e workspace; ignora skeleton, kanban, data*, panel e loja",
      },
    ],
    inProgress: [],
  },
  "frontend.uiKit": { supported: ["flowbite"], experimental: [], inProgress: [] },
  "backend.framework": { supported: ["nest"], experimental: [], inProgress: [] },
  "backend.database.provider": { supported: ["mongodb"], experimental: [], inProgress: [] },
  "backend.storage.provider": {
    supported: ["gcs"],
    experimental: [{ value: "s3", reason: "o upload gerado usa o armazenamento local" }],
    inProgress: [],
  },
  "backend.paymentGateways.provider": { supported: ["mercadoPago"], experimental: [], inProgress: ["asaas"] },
  "complementaryCode.backend.framework": { supported: ["nest"], experimental: [], inProgress: [] },
  "complementaryCode.frontend.framework": {
    supported: ["angular"],
    experimental: [{ value: "reactnative", reason: "o gerador do app React Native aplica o código complementar só nos fluxos que gera" }],
    inProgress: [],
  },
  "e2e.framework": { supported: ["playwright"], experimental: [], inProgress: [] },
  "project.skeleton": {
    supported: ["backoffice", "aiAgent", "ecommerce", "referralCommerce"],
    experimental: [
      { value: "marketplace", reason: "o gerador usa o mesmo núcleo do ecommerce" },
      { value: "service", reason: "o gerador trata como backoffice e não lê IBackend.service" },
      { value: "landingPage", reason: "o gerador entrega só o layout" },
    ],
    inProgress: ["courier"],
  },
  "aiAgentConfig.infrastructure.messengers": {
    supported: ["whatsapp"],
    experimental: [{ value: "telegram", reason: "não foi validado em conversa real" }],
    inProgress: [],
  },
  "deepseekIntegration.service": { supported: ["chat", "cost"], experimental: [], inProgress: [] },
  "openaiIntegration.service": { supported: ["chat", "transcription"], experimental: [], inProgress: [] },
  "mongodbIntegration.service": { supported: ["cost"], experimental: [], inProgress: [] },
};

// Tudo o que o contrato aceita para o campo (a união do tipo e o enum do schema).
export const acceptedValues = (field: TSupportField): string[] => {
  const entry: ISupportEntry = supportMatrix[field];
  return [...entry.supported, ...entry.experimental.map((item: IExperimentalValue) => item.value), ...entry.inProgress];
};

const reasonOf = (field: TSupportField, value: string | undefined): string | undefined =>
  supportMatrix[field].experimental.find((item: IExperimentalValue) => item.value === value)?.reason;

// Campos sem union de valores que o gerador também não entrega por completo.
const SEND_MESSAGE_REASON = "o gerador não lê IForm.sendMessage, então nenhuma mensagem é enviada";
const SERVICE_REASON = "o gerador não lê IBackend.service";

const findAll = (node: unknown, key: string, found: unknown[] = [], seen: WeakSet<object> = new WeakSet<object>()): unknown[] => {
  if (!node || typeof node !== "object" || seen.has(node)) return found;
  seen.add(node);
  if (Array.isArray(node)) {
    for (const item of node) findAll(item, key, found, seen);
    return found;
  }
  for (const [name, value] of Object.entries(node)) {
    if (name === key && value !== undefined) found.push(value);
    findAll(value, key, found, seen);
  }
  return found;
};

// Avisos de valor experimental. Não falha a montagem. Os campos de ambiente (frontend/backend) só valem no ambiente ativo.
export const checkSupportMatrix = (project: IProject): string[] => {
  const warnings: string[] = [];
  const warn = (field: string, value: string, reason: string | undefined): void => {
    if (reason) warnings.push(`${field} "${value}" é experimental: ${reason}.`);
  };

  warn("skeleton", project.skeleton, reasonOf("project.skeleton", project.skeleton));

  for (const frontend of (project.frontend ?? []).filter((item) => item.isActiveEnvironment)) {
    warn(`frontend[${frontend.environment}].framework`, frontend.framework, reasonOf("frontend.framework", frontend.framework));
  }

  for (const backend of (project.backend ?? []).filter((item) => item.isActiveEnvironment)) {
    const where = `backend[${backend.environment}]`;
    if (backend.storage) warn(`${where}.storage.provider`, backend.storage.provider, reasonOf("backend.storage.provider", backend.storage.provider));
    if (backend.service) warnings.push(`${where}.service é experimental: ${SERVICE_REASON}.`);
  }

  for (const messenger of project.aiAgentConfig?.infrastructure?.messengers ?? []) {
    warn("aiAgentConfig.infrastructure.messengers", messenger, reasonOf("aiAgentConfig.infrastructure.messengers", messenger));
  }

  const complementary = findAll(project.modules, "frontendComplementaryCode") as { framework?: string }[];
  const frameworks = new Set(complementary.map((item) => item?.framework).filter((item): item is string => !!item));
  for (const framework of frameworks) {
    warn("frontendComplementaryCode.framework", framework, reasonOf("complementaryCode.frontend.framework", framework));
  }

  const withSendMessage = [...findAll(project.modules, "sendMessage"), ...findAll(project.flows, "sendMessage")].filter(
    (value: unknown) => Array.isArray(value) && value.length > 0,
  );
  if (withSendMessage.length > 0) warnings.push(`IForm.sendMessage é experimental: ${SEND_MESSAGE_REASON}.`);

  return warnings;
};
