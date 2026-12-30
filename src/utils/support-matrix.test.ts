import { describe, expect, test } from "bun:test";
import type { IProject, IFrontend } from "../interfaces/project.interface";
import type { IBackend } from "../interfaces/project-backend.interface";
import type { IE2e } from "../interfaces/e2e.interface";
import type { IAiAgentConfig } from "../interfaces/ai-agent.interface";
import frontendRef from "../schemas/frontend.ref.json";
import backendRef from "../schemas/backend.ref.json";
import businessRulesRef from "../schemas/business-rules.ref.json";
import e2eRef from "../schemas/e2e.ref.json";
import projectSchema from "../schemas/project.schema.json";
import aiAgentRef from "../schemas/ai-agent-config.ref.json";
import { acceptedValues, checkSupportMatrix, supportMatrix, type TSupportField } from "./support-matrix";

type TSchema = { properties: Record<string, { enum?: string[]; items?: { enum?: string[] }; properties?: Record<string, { enum?: string[] }> }> };
const at = (schema: unknown): TSchema["properties"] => (schema as TSchema).properties;
const enumOf = (node: { enum?: string[] } | undefined): string[] => node?.enum ?? [];
const nested = (node: { properties?: Record<string, { enum?: string[] }> } | undefined, key: string): string[] => enumOf(node?.properties?.[key]);

const businessRulesFrameworks = (key: "backendComplementaryCode" | "frontendComplementaryCode"): string[] => {
  const found: string[][] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    for (const [name, value] of Object.entries(node)) {
      if (name === key) {
        const framework = (value as { properties?: { framework?: { enum?: string[] } } }).properties?.framework?.enum;
        if (framework) found.push(framework);
      }
      walk(value);
    }
  };
  walk(businessRulesRef);
  expect(found.length).toBeGreaterThan(0);
  for (const item of found) expect(item).toEqual(found[0]);
  return found[0];
};

const schemaEnums: Record<TSupportField, string[]> = {
  "frontend.framework": enumOf(at(frontendRef).framework),
  "frontend.uiKit": enumOf(at(frontendRef).uiKit),
  "backend.framework": enumOf(at(backendRef).framework),
  "backend.database.provider": nested(at(backendRef).database, "provider"),
  "backend.storage.provider": nested(at(backendRef).storage, "provider"),
  "backend.paymentGateways.provider": [
    ...new Set(
      ["marketplace", "service"].flatMap((key: string) => {
        const gateways = (at(backendRef)[key] as unknown as { properties: { paymentGateways: { items: { properties: { provider: { enum?: string[] } } } } } }).properties.paymentGateways;
        return gateways.items.properties.provider.enum ?? [];
      }),
    ),
  ],
  "complementaryCode.backend.framework": businessRulesFrameworks("backendComplementaryCode"),
  "complementaryCode.frontend.framework": businessRulesFrameworks("frontendComplementaryCode"),
  "e2e.framework": enumOf(at(e2eRef).framework),
  "project.skeleton": enumOf(at(projectSchema).skeleton),
  "aiAgentConfig.infrastructure.messengers": ((aiAgentRef as unknown as { properties: { infrastructure: { properties: { messengers: { items: { enum: string[] } } } } } }).properties.infrastructure.properties.messengers.items.enum),
  "deepseekIntegration.service": nested((at(projectSchema).deepseekIntegration.items as unknown) as never, "service"),
  "openaiIntegration.service": nested((at(projectSchema).openaiIntegration.items as unknown) as never, "service"),
  "mongodbIntegration.service": nested((at(projectSchema).mongodbIntegration.items as unknown) as never, "service"),
};

// Igualdade em tempo de compilação entre a união do TypeScript e os valores da matriz: um valor a mais ou a menos
// em qualquer lado deixa de compilar (rode `bunx tsc --noEmit`).
type TKeys<T extends string> = { [K in T]: true };
const typeUnions = {
  frontendFramework: { angular: true, reactnative: true } satisfies TKeys<IFrontend["framework"]>,
  frontendUiKit: { flowbite: true } satisfies TKeys<IFrontend["uiKit"]>,
  backendFramework: { nest: true } satisfies TKeys<IBackend["framework"]>,
  databaseProvider: { mongodb: true } satisfies TKeys<IBackend["database"]["provider"]>,
  storageProvider: { gcs: true, s3: true } satisfies TKeys<NonNullable<IBackend["storage"]>["provider"]>,
  e2eFramework: { playwright: true } satisfies TKeys<IE2e["framework"]>,
  skeleton: { backoffice: true, ecommerce: true, marketplace: true, referralCommerce: true, landingPage: true, service: true, aiAgent: true, courier: true } satisfies TKeys<IProject["skeleton"]>,
  messengers: { whatsapp: true, telegram: true } satisfies TKeys<IAiAgentConfig["infrastructure"]["messengers"][number]>,
  deepseekService: { chat: true, cost: true } satisfies TKeys<NonNullable<IProject["deepseekIntegration"]>[number]["service"]>,
  openaiService: { chat: true, transcription: true } satisfies TKeys<NonNullable<IProject["openaiIntegration"]>[number]["service"]>,
  mongodbService: { cost: true } satisfies TKeys<NonNullable<IProject["mongodbIntegration"]>[number]["service"]>,
};
type TAssertExact<A extends string, B extends string> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const exact: [
  TAssertExact<IFrontend["framework"], "angular" | "reactnative">,
  TAssertExact<IFrontend["uiKit"], "flowbite">,
  TAssertExact<IBackend["framework"], "nest">,
  TAssertExact<IBackend["database"]["provider"], "mongodb">,
  TAssertExact<NonNullable<IBackend["storage"]>["provider"], "gcs" | "s3">,
  TAssertExact<IE2e["framework"], "playwright">,
] = [true, true, true, true, true, true];

describe("matriz de suporte x contrato", () => {
  for (const field of Object.keys(supportMatrix) as TSupportField[]) {
    test(`${field}: o enum do schema é igual aos valores da matriz`, () => {
      expect([...schemaEnums[field]].sort()).toEqual([...acceptedValues(field)].sort());
    });
  }

  test("as uniões do TypeScript batem com a matriz", () => {
    expect(exact).toHaveLength(6);
    expect(Object.keys(typeUnions.frontendFramework).sort()).toEqual([...acceptedValues("frontend.framework")].sort());
    expect(Object.keys(typeUnions.frontendUiKit).sort()).toEqual([...acceptedValues("frontend.uiKit")].sort());
    expect(Object.keys(typeUnions.backendFramework).sort()).toEqual([...acceptedValues("backend.framework")].sort());
    expect(Object.keys(typeUnions.databaseProvider).sort()).toEqual([...acceptedValues("backend.database.provider")].sort());
    expect(Object.keys(typeUnions.storageProvider).sort()).toEqual([...acceptedValues("backend.storage.provider")].sort());
    expect(Object.keys(typeUnions.e2eFramework).sort()).toEqual([...acceptedValues("e2e.framework")].sort());
    expect(Object.keys(typeUnions.skeleton).sort()).toEqual([...acceptedValues("project.skeleton")].sort());
    expect(Object.keys(typeUnions.messengers).sort()).toEqual([...acceptedValues("aiAgentConfig.infrastructure.messengers")].sort());
    expect(Object.keys(typeUnions.deepseekService).sort()).toEqual([...acceptedValues("deepseekIntegration.service")].sort());
    expect(Object.keys(typeUnions.openaiService).sort()).toEqual([...acceptedValues("openaiIntegration.service")].sort());
    expect(Object.keys(typeUnions.mongodbService).sort()).toEqual([...acceptedValues("mongodbIntegration.service")].sort());
  });

  test("courier e asaas continuam aceitos, sem aviso", () => {
    expect(supportMatrix["project.skeleton"].inProgress).toContain("courier");
    expect(supportMatrix["backend.paymentGateways.provider"].inProgress).toContain("asaas");
    expect(checkSupportMatrix({ skeleton: "courier" } as unknown as IProject)).toEqual([]);
  });

  test("os valores removidos não estão mais em nenhum enum", () => {
    const all = Object.values(schemaEnums).flat();
    for (const gone of ["flutter", "react", "svelte", "vue", "antdesign", "bootstrap", "material", "functions", "lambda", "laravel", "dotnet", "mariadb", "oracle", "postgresql", "mysql", "sqlite", "sqlserver", "azure", "pagSeguro", "unionPay", "cypress", "webdriverio", "socialNetwork", "embedding", "custom"]) {
      expect(all).not.toContain(gone);
    }
  });
});

describe("avisos de valores experimentais", () => {
  const project = (extra: object = {}): IProject => ({ id: "p", title: "p", skeleton: "backoffice", ...extra }) as unknown as IProject;

  test("projeto só com valores completos não avisa", () => {
    expect(checkSupportMatrix(project())).toEqual([]);
    expect(checkSupportMatrix(project({ backend: [{ environment: "dev", isActiveEnvironment: true, storage: { provider: "gcs" } }] }))).toEqual([]);
  });

  test("cada valor experimental avisa o campo e o que o gerador não entrega", () => {
    const warnings = checkSupportMatrix(
      project({
        skeleton: "landingPage",
        frontend: [{ environment: "dev", isActiveEnvironment: true, framework: "reactnative" }],
        backend: [{ environment: "dev", isActiveEnvironment: true, storage: { provider: "s3" }, service: {} }],
        aiAgentConfig: { infrastructure: { messengers: ["whatsapp", "telegram"] } },
        modules: [{ components: [{ sendMessage: [{ type: "email" }], backendComplementaryCode: undefined }] }],
      }),
    );
    const text = warnings.join("\n");
    expect(text).toContain('skeleton "landingPage" é experimental: o gerador entrega só o layout');
    expect(text).toContain('frontend[dev].framework "reactnative" é experimental');
    expect(text).toContain('storage.provider "s3" é experimental: o upload gerado usa o armazenamento local');
    expect(text).toContain("backend[dev].service é experimental");
    expect(text).toContain('messengers "telegram" é experimental: não foi validado em conversa real');
    expect(text).toContain("IForm.sendMessage é experimental");
    expect(warnings).toHaveLength(6);
  });

  test("ambiente inativo não avisa e marketplace e service avisam pelo skeleton", () => {
    expect(checkSupportMatrix(project({ frontend: [{ environment: "dev", isActiveEnvironment: false, framework: "reactnative" }] }))).toEqual([]);
    expect(checkSupportMatrix(project({ skeleton: "marketplace" }))[0]).toContain("mesmo núcleo do ecommerce");
    expect(checkSupportMatrix(project({ skeleton: "service" }))[0]).toContain("trata como backoffice");
  });

  test("código complementar de frontend em reactnative avisa", () => {
    const warnings = checkSupportMatrix(project({ modules: [{ components: [{ businessRules: [{ rule: "r", frontendComplementaryCode: { framework: "reactnative" } }] }] }] }));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("frontendComplementaryCode.framework");
  });
});
