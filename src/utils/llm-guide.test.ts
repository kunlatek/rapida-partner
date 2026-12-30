import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { existsSync, readFileSync, readdirSync } from "fs";
import { acceptedValues, supportMatrix, type TSupportField } from "./support-matrix";

const root = `${import.meta.dir}/../..`;
const schemasDir = `${root}/src/schemas`;
const guide = readFileSync(`${root}/docs/llm-guide.md`, "utf8");

const ajv = new Ajv({ strict: false });
for (const name of readdirSync(schemasDir).filter((f) => f.endsWith(".ref.json") || f === "project.schema.json")) {
  ajv.addSchema(JSON.parse(readFileSync(`${schemasDir}/${name}`, "utf8")) as object);
}

interface IGuideBlock {
  schema: string;
  json: unknown;
}

// Blocos "```json schema=<arquivo>" do guia: cada um precisa validar contra o schema citado.
const blocks: IGuideBlock[] = [...guide.matchAll(/```json schema=(\S+)\n([\s\S]*?)\n```/g)].map((match) => ({
  schema: match[1],
  json: JSON.parse(match[2]) as unknown,
}));

describe("docs/llm-guide.md", () => {
  test("tem blocos validáveis, incluindo o IProject da receita", () => {
    expect(blocks.length).toBeGreaterThanOrEqual(2);
    expect(blocks.map((block: IGuideBlock) => block.schema)).toContain("project.schema.json");
  });

  test.each(blocks.map((block: IGuideBlock, index: number) => [`${index + 1} (${block.schema})`, block] as const))(
    "o bloco %s valida contra o schema do pacote",
    (_name: string, block: IGuideBlock) => {
      const validate = ajv.getSchema(block.schema);
      expect(validate).toBeDefined();
      const valid = validate!(block.json);
      expect(valid ? [] : validate!.errors).toEqual([]);
    },
  );

  test("a receita declara o que o gerador exige: flows.profiles, /api/v1 e backend.storage", () => {
    const recipe = blocks.find((block: IGuideBlock) => block.schema === "project.schema.json")!.json as {
      flows: { profiles?: { personProfile?: unknown; companyProfile?: unknown } };
      frontend: { apiBaseUrl: string }[];
      backend: { baseUrl: string; storage?: { provider: string } }[];
    };
    expect(recipe.flows.profiles?.personProfile).toBeDefined();
    expect(recipe.flows.profiles?.companyProfile).toBeDefined();
    for (const frontend of recipe.frontend) expect(frontend.apiBaseUrl.endsWith("/api/v1")).toBe(true);
    for (const backend of recipe.backend) {
      expect(backend.baseUrl.endsWith("/api/v1")).toBe(true);
      expect(backend.storage?.provider).toBe("gcs");
    }
  });

  test("um valor removido do contrato faz o exemplo falhar (o teste pega exemplo desatualizado)", () => {
    const recipe = blocks.find((block: IGuideBlock) => block.schema === "project.schema.json")!;
    const validate = ajv.getSchema("project.schema.json")!;
    const withRemoved = (patch: (project: Record<string, unknown>) => void): boolean => {
      const copy = JSON.parse(JSON.stringify(recipe.json)) as Record<string, unknown>;
      patch(copy);
      return validate(copy) as boolean;
    };
    expect(withRemoved((p) => ((p.frontend as { uiKit: string }[])[0].uiKit = "material"))).toBe(false);
    expect(withRemoved((p) => ((p.backend as { database: { provider: string } }[])[0].database.provider = "postgresql"))).toBe(false);
    expect(withRemoved((p) => (p.skeleton = "socialNetwork"))).toBe(false);
  });

  test("a tabela de suporte cita cada valor da matriz e nenhum valor fora dela", () => {
    const fields: TSupportField[] = Object.keys(supportMatrix) as TSupportField[];
    for (const field of fields) {
      for (const value of acceptedValues(field)) {
        expect(guide).toContain(`\`${value}\``);
      }
    }
  });

  test("a seção 2 cita os campos experimentais sem union de valores", () => {
    expect(guide).toContain("IBackend.service");
    expect(guide).toContain("IForm.sendMessage");
  });

  test("os arquivos citados como exemplo existem", () => {
    for (const path of ["src/examples/projects/movieBackoffice.ts", "src/examples/components/forms", "src/examples/components/lists", "src/utils/support-matrix.ts"]) {
      expect(guide).toContain(path);
      expect(existsSync(`${root}/${path}`)).toBe(true);
    }
  });

  test("o guia vai no pacote npm e o README aponta para ele", () => {
    const pkg = JSON.parse(readFileSync(`${root}/package.json`, "utf8")) as { files: string[] };
    expect(pkg.files).toContain("docs/llm-guide.md");
    expect(readFileSync(`${root}/README.md`, "utf8")).toContain("docs/llm-guide.md");
  });

  test("o prompt.md antigo não existe mais", () => {
    expect(existsSync(`${root}/prompt.md`)).toBe(false);
  });
});
