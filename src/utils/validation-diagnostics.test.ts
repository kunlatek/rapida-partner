import { describe, expect, test } from "bun:test";
import { spawnSync } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { validateProjectJsonDiagnostics } from "./json";
import { closestMatch, editDistance, toReadablePath, warningToDiagnostic, buildValidationReport } from "./validation-diagnostics";

const baseProject = (): any => ({
  id: "movieBackoffice",
  title: "Movie Backoffice",
  description: "Sistema de filmes.",
  skeleton: "backoffice",
  modules: [
    {
      id: "movieModule",
      title: "Filme",
      icon: "video",
      components: [
        {
          title: "Gerenciar gênero",
          userStory: "Como usuário, quero cadastrar gêneros.",
          componentType: "form",
          id: "movieGenreForm",
          guards: "isAuthorized",
          elements: [
            { type: "input", dataType: "text", label: "Nome", name: "name", isRequired: true },
            { type: "input", dataType: "text", label: "Descrição", name: "description" },
          ],
          contracts: [
            {
              id: "movieGenres",
              endpoint: "/movie-genres",
              actions: ["create", "get"],
              request: { entity: "movieGenres", description: "", fields: [{ name: "name", dataType: "text", isRequired: true, maxSize: 255 }] },
            },
          ],
        },
      ],
    },
  ],
});

describe("validateProjectJsonDiagnostics", () => {
  test("projeto válido não traz erros", () => {
    const result = validateProjectJsonDiagnostics(baseProject(), "project");
    expect(result).toEqual({ valid: true, errors: [] });
  });

  test("reporta os dois erros da reprodução, um diagnóstico cada", () => {
    const project = baseProject();
    const elements = project.modules[0].components[0].elements;
    elements[0].type = "textt";
    delete elements[1].label;

    const { valid, errors } = validateProjectJsonDiagnostics(project, "project");

    expect(valid).toBe(false);
    expect(errors).toHaveLength(2);

    const typeError = errors.find((error) => error.path.endsWith("/elements/0/type"))!;
    expect(typeError.severity).toBe("error");
    expect(typeError.received).toBe("textt");
    expect(typeError.expected).toEqual(expect.arrayContaining(["input", "select", "checkbox"]));
    expect(typeof typeError.suggestion).toBe("string");
    expect(typeError.expected as string[]).toContain(typeError.suggestion!);

    const labelError = errors.find((error) => error.path.endsWith("/elements/1/label"))!;
    expect(labelError.code).toBe("required");
    expect(labelError.message).toContain("label");
  });

  test("oneOf com discriminador aponta só o ramo do type declarado", () => {
    const project = baseProject();
    const elements = project.modules[0].components[0].elements;
    delete elements[0].label; // type "input" válido, mas sem label

    const { errors } = validateProjectJsonDiagnostics(project, "project");

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe("required");
    expect(errors[0].path).toBe("/modules/0/components/0/elements/0/label");
    // nenhuma entrada de const de outros tipos de element
    expect(errors.some((error) => error.code === "const")).toBe(false);
  });

  test("readablePath usa os ids de módulo e componente", () => {
    const project = baseProject();
    delete project.modules[0].components[0].elements[1].label;

    const { errors } = validateProjectJsonDiagnostics(project, "project");

    expect(errors[0].readablePath).toBe("modules[movieModule].components[movieGenreForm].elements[1].label");
  });

  test("propriedade desconhecida traz sugestão da propriedade mais próxima", () => {
    const project = baseProject();
    project.menu = { homeGrup: "Início" };

    const { errors } = validateProjectJsonDiagnostics(project, "project");
    const unknown = errors.find((error) => error.code === "additionalProperties");

    expect(unknown).toBeDefined();
    expect(unknown!.path).toBe("/menu/homeGrup");
    expect(unknown!.suggestion).toBe("homeGroup");
  });
});

describe("auxiliares", () => {
  test("distância de edição e valor mais próximo", () => {
    expect(editDistance("textt", "text")).toBe(1);
    expect(closestMatch("textt", ["input", "text", "select"])).toBe("text");
    expect(closestMatch(42, ["a"])).toBeUndefined();
  });

  test("toReadablePath usa id só em modules e components", () => {
    const root = { modules: [{ id: "m", components: [{ id: "c", elements: [{ id: "e" }] }] }] };
    expect(toReadablePath("/modules/0/components/0/elements/0", root)).toBe("modules[m].components[c].elements[0]");
    expect(toReadablePath("", root)).toBe("(raiz)");
  });

  test("avisos entram no relatório no mesmo formato", () => {
    const report = buildValidationReport([], ["algo suspeito"]);
    expect(report.valid).toBe(true);
    expect(report.warnings).toEqual([warningToDiagnostic("algo suspeito")]);
    expect(report.warnings[0].severity).toBe("warning");
  });
});

describe("--report", () => {
  const writeProject = (dir: string, mutate?: (project: any) => void): string => {
    const project = baseProject();
    mutate?.(project);
    const file = path.join(dir, "project.ts");
    fs.writeFileSync(file, `export const project = ${JSON.stringify(project)};\n`);
    return file;
  };
  const run = (dir: string, file: string) => {
    const report = path.join(dir, "report.json");
    const result = spawnSync("bun", [path.resolve(__dirname, "../../index.ts"), file, path.join(dir, "out.json"), "--report", report], {
      encoding: "utf8",
      cwd: dir,
    });
    return { result, report: fs.existsSync(report) ? JSON.parse(fs.readFileSync(report, "utf8")) : undefined };
  };

  test("projeto válido grava { valid: true, errors: [], warnings }", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapida-report-"));
    try {
      const { result, report } = run(dir, writeProject(dir));
      expect(result.status).toBe(0);
      expect(report.valid).toBe(true);
      expect(report.errors).toEqual([]);
      expect(Array.isArray(report.warnings)).toBe(true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test("projeto inválido grava os erros e sai com código 1", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rapida-report-"));
    try {
      const file = writeProject(dir, (project) => {
        project.modules[0].components[0].elements[0].type = "textt";
        delete project.modules[0].components[0].elements[1].label;
      });
      const { result, report } = run(dir, file);
      expect(result.status).toBe(1);
      expect(report.valid).toBe(false);
      expect(report.errors).toHaveLength(2);
      expect(report.errors[0]).toHaveProperty("readablePath");
      expect(result.stderr).toContain("movieGenreForm");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
