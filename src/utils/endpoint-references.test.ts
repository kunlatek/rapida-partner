import { describe, expect, test } from "bun:test";
import type { IProject } from "../interfaces/project.interface";
import { checkEndpointReferences, endpointSegments } from "./endpoint-references";

const input = (name: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({ type: "input", name, label: name, dataType: "text", ...extra });
const form = (id: string, endpoint: string, elements: unknown[], extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  componentType: "form",
  id,
  elements,
  contracts: [{ id, endpoint, actions: ["create"] }],
  ...extra,
});
const list = (id: string, endpoint: string, properties: string[]): Record<string, unknown> => ({
  componentType: "list",
  id,
  dataSource: { endpoint, paramType: "query" },
  listItems: properties.map((property) => ({ property, type: "title", dataType: "text" })),
});
const autocomplete = (name: string, endpoint: string): Record<string, unknown> => ({
  type: "autocomplete",
  name,
  label: name,
  dataType: "uniqueidentifier",
  optionsApi: { endpoint, labelField: ["name"], valueField: "_id", paramsToFilter: ["name"], paramType: "query", relatedEntity: "x" },
});
const projectWith = (components: unknown[], extra: Record<string, unknown> = {}): IProject =>
  ({ id: "p", modules: [{ id: "m", components }], ...extra }) as unknown as IProject;

const genreForm = form("movieGenreForm", "/movie-genres", [input("name"), input("slug")]);

describe("endpointSegments", () => {
  test("normaliza prefixo /api, barras, query e parâmetros de rota", () => {
    expect(endpointSegments("/api/movie-genres")).toEqual(["movie-genres"]);
    expect(endpointSegments("movie-genres/")).toEqual(["movie-genres"]);
    expect(endpointSegments("/movies/:id/cast?x=1")).toEqual(["movies", "cast"]);
  });

  test("URL externa e vazio não têm segmentos", () => {
    expect(endpointSegments("https://viacep.com.br/ws")).toBeUndefined();
    expect(endpointSegments("")).toBeUndefined();
  });
});

describe("endpoint-sem-produtor", () => {
  test("lista e autocomplete com contrato no projeto não avisam, com ou sem o prefixo /api", () => {
    const project = projectWith([genreForm, list("l", "/api/movie-genres", ["name"]), form("f", "/movies", [autocomplete("genreId", "/movie-genres")])]);
    expect(checkEndpointReferences(project)).toEqual([]);
  });

  test("dataSource.endpoint inexistente avisa, com o caminho e a sugestão do mais próximo", () => {
    const [diagnostic, ...rest] = checkEndpointReferences(projectWith([genreForm, list("movieGenreList", "/movie-genre", ["name"])]));
    expect(rest).toEqual([]);
    expect(diagnostic).toMatchObject({
      severity: "warning",
      code: "endpoint-sem-produtor",
      path: "/modules/0/components/1/dataSource/endpoint",
      suggestion: "/movie-genres",
    });
    expect(diagnostic.readablePath).toBe("modules[m].components[movieGenreList].dataSource.endpoint");
  });

  test("optionsApi de um autocomplete, mesmo aninhado em array, sem produtor", () => {
    const array = { type: "array", name: "items", label: "items", elements: [autocomplete("productId", "/outro-inexistente")] };
    const [diagnostic] = checkEndpointReferences(projectWith([genreForm, form("f", "/movies", [array])]));
    expect(diagnostic?.code).toBe("endpoint-sem-produtor");
    expect(diagnostic?.path).toBe("/modules/0/components/1/elements/0/elements/0/optionsApi/endpoint");
  });

  test("endpoint de sistema do gerador e API externa não avisam", () => {
    const project = projectWith([
      form("f", "/movies", [autocomplete("userId", "/users"), autocomplete("cep", "https://viacep.com.br"), { ...autocomplete("x", "/qualquer"), optionsApi: { ...(autocomplete("x", "/qualquer").optionsApi as object), isNotKunlatekResponse: true } }]),
    ]);
    expect(checkEndpointReferences(project)).toEqual([]);
  });

  test("o contrato da própria lista não conta como produtor; o do kanban conta", () => {
    const ownList = { ...list("l", "/typo-genres", ["name"]), contracts: [{ id: "l", endpoint: "/typo-genres", actions: ["read"] }] };
    const [diagnostic] = checkEndpointReferences(projectWith([ownList]), true);
    expect(diagnostic).toMatchObject({ code: "endpoint-sem-produtor", severity: "error" });
    const board = { componentType: "kanban", id: "board", contracts: [{ id: "board", endpoint: "/boards", actions: ["create"] }] };
    expect(checkEndpointReferences(projectWith([board, list("l2", "/boards", [])]), true)).toEqual([]);
  });

  test("contrato de flows (perfil) também conta como produtor", () => {
    const project = projectWith([form("f", "/movies", [autocomplete("personId", "/person-profiles")])], {
      flows: { profiles: { personProfile: form("personProfile", "/person-profiles", [input("name")]) } },
    });
    expect(checkEndpointReferences(project)).toEqual([]);
  });

  test("com strict o mesmo desvio vira erro", () => {
    const [diagnostic] = checkEndpointReferences(projectWith([list("l", "/nao-existe", ["name"])]), true);
    expect(diagnostic?.severity).toBe("error");
  });
});

describe("coluna-sem-campo", () => {
  test("coluna que o form do endpoint declara, ou campo de registro, não avisa", () => {
    expect(checkEndpointReferences(projectWith([genreForm, list("l", "/movie-genres", ["name", "createdAt", "_id"])]))).toEqual([]);
  });

  test("property inexistente avisa com o caminho da coluna e a sugestão", () => {
    const [diagnostic, ...rest] = checkEndpointReferences(projectWith([genreForm, list("l", "/movie-genres", ["name", "naoExiste", "slugg"])]));
    expect(diagnostic).toMatchObject({ code: "coluna-sem-campo", path: "/modules/0/components/1/listItems/1/property", severity: "warning" });
    expect(rest[0]).toMatchObject({ path: "/modules/0/components/1/listItems/2/property", suggestion: "slug" });
  });

  test("caminho com ponto confere só o primeiro segmento", () => {
    const project = projectWith([genreForm, list("l", "/movie-genres", ["name.first", "naoExiste.first"])]);
    expect(checkEndpointReferences(project).map((item) => item.path)).toEqual(["/modules/0/components/1/listItems/1/property"]);
  });

  test("relação populada (musicGenre.name para musicGenreId, plural incluído) não avisa", () => {
    const musicForm = form("musicForm", "/musics", [input("title"), autocomplete("musicGenreId", "/movie-genres"), autocomplete("composerId", "/movie-genres")]);
    const project = projectWith([genreForm, musicForm, list("l", "/musics", ["title", "musicGenre.name", "composers.name"])]);
    expect(checkEndpointReferences(project)).toEqual([]);
  });

  test("vários forms no mesmo endpoint: o caso é ambíguo e só avisa, mesmo com strict", () => {
    const other = form("otherForm", "/movie-genres", [input("outro")]);
    const [diagnostic] = checkEndpointReferences(projectWith([genreForm, other, list("l", "/movie-genres", ["naoExiste"])]), true);
    expect(diagnostic).toMatchObject({ code: "coluna-sem-campo", severity: "warning" });
    expect(diagnostic?.message).toContain("vários forms");
  });

  test("um form com dois contratos (ou contracts + publicContracts) é um só form: a coluna inexistente é erro com strict", () => {
    const twoContracts = form("movieGenreForm", "/movie-genres", [input("name")], {
      contracts: [
        { id: "a", endpoint: "/movie-genres", actions: ["create"] },
        { id: "b", endpoint: "/movie-genres", actions: ["update"] },
      ],
      publicContracts: [{ id: "c", endpoint: "/movie-genres", actions: ["read"] }],
    });
    const [diagnostic] = checkEndpointReferences(projectWith([twoContracts, list("l", "/movie-genres", ["naoExiste"])]), true);
    expect(diagnostic).toMatchObject({ code: "coluna-sem-campo", severity: "error" });
    expect(diagnostic?.message).not.toContain("vários forms");
  });

  test("coluna citada no código complementar do backend é calculada: só avisa, mesmo com strict", () => {
    const withCode = form("movieGenreForm", "/movie-genres", [input("name")], {
      businessRules: [{ rule: { description: "d", backendComplementaryCode: { framework: "nest", code: [{ code: "return { ...item, appliedLabel: 'x' };" }] } } }],
    });
    const [diagnostic] = checkEndpointReferences(projectWith([withCode, list("l", "/movie-genres", ["appliedLabel"])]), true);
    expect(diagnostic).toMatchObject({ severity: "warning" });
    expect(diagnostic?.message).toContain("calculada no servidor");
  });

  test("lista de endpoint de sistema ou sem form não é conferida", () => {
    expect(checkEndpointReferences(projectWith([list("l", "/users", ["qualquer"])]))).toEqual([]);
  });
});

describe("e2e-modulo-inexistente", () => {
  test("moduleId que não está em modules[] avisa; existente ou ausente não", () => {
    expect(checkEndpointReferences(projectWith([genreForm], { e2e: { framework: "playwright", moduleId: "m" } }))).toEqual([]);
    expect(checkEndpointReferences(projectWith([genreForm], { e2e: { framework: "playwright" } }))).toEqual([]);
    const [diagnostic] = checkEndpointReferences(projectWith([genreForm], { e2e: { framework: "playwright", moduleId: "mm" } }), true);
    expect(diagnostic).toMatchObject({ code: "e2e-modulo-inexistente", severity: "error", path: "/e2e/moduleId", suggestion: "m" });
  });
});

describe("autocompletes de rapida-projects#279 (estado anterior à correção)", () => {
  // Os três campos do administrado que respondiam 404: o contrato só existe fora do projeto (ou com outro nome).
  const array = (name: string, element: Record<string, unknown>): Record<string, unknown> => ({ type: "array", name, label: name, elements: [element] });
  const administrado = projectWith(
    [
      form("pollForm", "/polls", [array("questionsAndAnswers", autocomplete("questionAndAnswers", "/question-and-answers"))]),
      form("projectStepForm", "/project-steps", [array("projectsModules", autocomplete("projectModuleId", "/project-modules"))]),
      form("outsourcingProjectStepForm", "/outsourcing-project-steps", [array("outsourcingProjectsModules", autocomplete("outsourcingProjectModuleId", "/outsourcing-project-modules"))]),
      form("rapidaProjectModuleForm", "/rapida-project-modules", [input("name")]),
    ],
  );

  test("os três autocompletes são detectados, com o caminho de cada um", () => {
    const diagnostics = checkEndpointReferences(administrado);
    expect(diagnostics.map((item) => item.message.match(/"([^"]+)"/)?.[1])).toEqual(["/question-and-answers", "/project-modules", "/outsourcing-project-modules"]);
    expect(diagnostics.map((item) => item.readablePath)).toEqual([
      "modules[m].components[pollForm].elements[0].elements[0].optionsApi.endpoint",
      "modules[m].components[projectStepForm].elements[0].elements[0].optionsApi.endpoint",
      "modules[m].components[outsourcingProjectStepForm].elements[0].elements[0].optionsApi.endpoint",
    ]);
  });

  test("com strict os três viram erro", () => {
    expect(checkEndpointReferences(administrado, true).map((item) => item.severity)).toEqual(["error", "error", "error"]);
  });

  test("a sugestão aponta o contrato mais parecido", () => {
    const [, second] = checkEndpointReferences(administrado);
    expect(second?.suggestion).toBe("/rapida-project-modules");
  });
});
