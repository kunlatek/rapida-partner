import type { ErrorObject, ValidateFunction } from "ajv";

/**
 * Diagnóstico de validação legível por máquina (e por IA).
 *
 * Transforma a lista crua do ajv (`allErrors` + `verbose`) em um diagnóstico por erro real:
 * em `oneOf`/`anyOf` só o ramo do valor declarado é reportado e um valor fora de todos os
 * ramos vira um diagnóstico único com os valores aceitos.
 */

export type TValidationSeverity = "error" | "warning";

export interface IValidationDiagnostic {
  severity: TValidationSeverity;
  /** Keyword do ajv (`required`, `const`, `enum`, `type`...) ou código da regra (`reference`...). */
  code: string;
  /** JSON Pointer para o ponto com problema (`/modules/0/components/0/elements/1/label`). */
  path: string;
  /** Mesmo caminho com os ids de módulo e componente (`modules[movieModule].components[movieGenreForm].elements[1].label`). */
  readablePath: string;
  message: string;
  expected?: unknown;
  received?: unknown;
  suggestion?: string;
}

export interface IValidationReport {
  valid: boolean;
  errors: IValidationDiagnostic[];
  warnings: IValidationDiagnostic[];
}

type TAjvError = ErrorObject & { data?: any; schema?: any };
type TCompileBranch = (branch: any) => ValidateFunction | undefined;

/** Segmentos de array cujo item é citado pelo `id` em vez do índice. */
const ID_ARRAYS = new Set(["modules", "components"]);

const decodePointerSegment = (segment: string): string =>
  segment.replace(/~1/g, "/").replace(/~0/g, "~");

const encodePointerSegment = (segment: string): string =>
  segment.replace(/~/g, "~0").replace(/\//g, "~1");

const splitPointer = (pointer: string): string[] =>
  pointer === "" ? [] : pointer.slice(1).split("/").map(decodePointerSegment);

const joinPointer = (segments: string[]): string =>
  segments.map((segment) => "/" + encodePointerSegment(segment)).join("");

const isObject = (value: unknown): value is Record<string, any> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** `modules/0/components/1/elements/2/label` → `modules[movieModule].components[form].elements[2].label`. */
export const toReadablePath = (pointer: string, root: unknown): string => {
  let node: any = root;
  let readable = "";
  for (const segment of splitPointer(pointer)) {
    if (Array.isArray(node)) {
      const item = node[Number(segment)];
      const arrayName = readable.split(".").pop()?.replace(/\[.*$/, "") ?? "";
      const useId = ID_ARRAYS.has(arrayName) && isObject(item) && typeof item.id === "string" && item.id !== "";
      readable += `[${useId ? item.id : segment}]`;
      node = item;
    } else {
      readable += (readable === "" ? "" : ".") + segment;
      node = isObject(node) ? node[segment] : undefined;
    }
  }
  return readable === "" ? "(raiz)" : readable;
};

const getAtPointer = (pointer: string, root: unknown): unknown => {
  let node: any = root;
  for (const segment of splitPointer(pointer)) {
    if (node === undefined || node === null) return undefined;
    node = node[segment];
  }
  return node;
};

/** Distância de edição (Levenshtein com troca de letras vizinhas), para sugerir o valor mais próximo. */
export const editDistance = (a: string, b: string): number => {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
};

/**
 * Candidato mais próximo do valor recebido. `lenient` (valores de enum/const) aceita candidatos mais
 * distantes; o modo estrito (nomes de propriedade) só sugere erros de digitação.
 */
export const closestMatch = (received: unknown, candidates: unknown[], lenient = true): string | undefined => {
  if (typeof received !== "string") return undefined;
  const strings = candidates.filter((candidate): candidate is string => typeof candidate === "string");
  let best: string | undefined;
  let bestDistance = Infinity;
  for (const candidate of strings) {
    const distance = editDistance(received.toLowerCase(), candidate.toLowerCase());
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  if (best === undefined) return undefined;
  // Só sugere se o candidato ainda se parece com o valor (evita sugestão aleatória).
  const size = Math.max(received.length, best.length);
  const limit = lenient ? Math.max(2, Math.floor(size * 0.8)) : Math.max(1, Math.floor(size / 3));
  return bestDistance <= limit ? best : undefined;
};

const describe = (value: unknown): string => {
  if (value === undefined) return "ausente";
  const text = JSON.stringify(value);
  return text !== undefined && text.length > 80 ? text.slice(0, 77) + "..." : String(text);
};

const typeOf = (value: unknown): string =>
  value === null ? "null" : Array.isArray(value) ? "array" : typeof value;

const makeDiagnostic = (
  error: TAjvError,
  root: unknown,
  basePath: string,
): IValidationDiagnostic => {
  const params: any = error.params ?? {};
  let pointer = basePath + error.instancePath;
  let code: string = error.keyword;
  let message: string;
  let expected: unknown;
  let received: unknown;
  let suggestion: string | undefined;

  switch (error.keyword) {
    case "required": {
      const property = String(params.missingProperty);
      pointer = `${pointer}/${encodePointerSegment(property)}`;
      message = `Propriedade obrigatória ausente: "${property}".`;
      break;
    }
    case "additionalProperties": {
      const property = String(params.additionalProperty);
      const known = isObject(error.parentSchema?.properties) ? Object.keys(error.parentSchema.properties) : [];
      pointer = `${pointer}/${encodePointerSegment(property)}`;
      message = `Propriedade desconhecida: "${property}".`;
      if (known.length > 0) expected = known;
      received = property;
      suggestion = closestMatch(property, known, false);
      break;
    }
    case "const": {
      expected = [params.allowedValue];
      received = getAtPointer(pointer, root);
      message = `Valor inválido: esperado ${describe(params.allowedValue)}, recebido ${describe(received)}.`;
      suggestion = closestMatch(received, [params.allowedValue]);
      break;
    }
    case "enum": {
      expected = params.allowedValues;
      received = getAtPointer(pointer, root);
      message = `Valor inválido: ${describe(received)} não está entre os valores aceitos.`;
      suggestion = closestMatch(received, params.allowedValues ?? []);
      break;
    }
    case "type": {
      expected = params.type;
      received = typeOf(getAtPointer(pointer, root));
      message = `Tipo inválido: esperado ${Array.isArray(params.type) ? params.type.join(" ou ") : params.type}, recebido ${received}.`;
      break;
    }
    case "pattern": {
      received = getAtPointer(pointer, root);
      expected = params.pattern;
      message = `Valor ${describe(received)} não confere com o padrão ${params.pattern}.`;
      break;
    }
    case "oneOf":
    case "anyOf": {
      message = "O valor não atende nenhuma das alternativas aceitas.";
      break;
    }
    default: {
      message = `Valor inválido (${error.keyword}): ${error.message ?? "falhou na validação"}.`;
      received = getAtPointer(pointer, root);
      expected = params;
    }
  }

  const diagnostic: IValidationDiagnostic = {
    severity: "error",
    code,
    path: pointer,
    readablePath: toReadablePath(pointer, root),
    message,
  };
  if (expected !== undefined) diagnostic.expected = expected;
  if (received !== undefined) diagnostic.received = received;
  if (suggestion !== undefined) diagnostic.suggestion = suggestion;
  return diagnostic;
};

const signature = (error: TAjvError): string =>
  `${error.instancePath}|${error.keyword}|${JSON.stringify(error.params ?? {})}`;

const isCombinator = (error: TAjvError): boolean => error.keyword === "oneOf" || error.keyword === "anyOf";

/** Erros de uma validação de ramo, com o caminho relativo ao valor do `oneOf`. */
const validateBranch = (compileBranch: TCompileBranch, branch: any, data: unknown): TAjvError[] | undefined => {
  const validate = compileBranch(branch);
  if (!validate) return undefined;
  if (validate(data)) return [];
  return (validate.errors ?? []) as TAjvError[];
};

/**
 * Propriedade que discrimina os ramos: aquela cujo `const` falha em mais de um ramo e em mais
 * da metade deles (ex.: `type` do element, `componentType` do component).
 */
const findDiscriminators = (branchErrors: TAjvError[][]): Set<string> => {
  const failures = new Map<string, number>();
  for (const errors of branchErrors) {
    const seen = new Set<string>();
    for (const error of errors) {
      if (error.keyword !== "const" && error.keyword !== "enum") continue;
      const segments = splitPointer(error.instancePath);
      if (segments.length === 1) seen.add(segments[0]);
    }
    for (const property of seen) failures.set(property, (failures.get(property) ?? 0) + 1);
  }
  const discriminators = new Set<string>();
  for (const [property, count] of failures) {
    if (count >= 2 && count > branchErrors.length / 2) discriminators.add(property);
  }
  return discriminators;
};

const diagnoseCombinator = (
  combinator: TAjvError,
  root: unknown,
  basePath: string,
  compileBranch: TCompileBranch,
  consumed: Set<string>,
): IValidationDiagnostic[] | undefined => {
  const branches: any[] | undefined = Array.isArray(combinator.schema) ? combinator.schema : undefined;
  if (!branches || branches.length === 0) return undefined;
  const data = combinator.data;

  const results = branches.map((branch) => validateBranch(compileBranch, branch, data));
  if (results.some((result) => result === undefined)) return undefined;
  const branchErrors = results as TAjvError[][];

  // Os erros crus desses ramos já estão na lista plana: marcá-los como consumidos.
  for (const errors of branchErrors) {
    for (const error of errors) consumed.add(signature({ ...error, instancePath: combinator.instancePath + error.instancePath }));
  }

  const discriminators = findDiscriminators(branchErrors);
  const pointerOf = (error: TAjvError) => basePath + combinator.instancePath + error.instancePath;

  if (discriminators.size > 0 && isObject(data)) {
    const disc = [...discriminators].find((property) => data[property] !== undefined) ?? [...discriminators][0];
    const mismatches = (errors: TAjvError[]) =>
      errors.some((error) => (error.keyword === "const" || error.keyword === "enum") && error.instancePath === `/${encodePointerSegment(disc)}`);
    const matching = branchErrors.filter((errors) => !mismatches(errors));

    if (matching.length === 0) {
      // Valor fora de todos os ramos: um único diagnóstico, com os valores aceitos.
      const accepted = new Set<unknown>();
      for (const errors of branchErrors) {
        for (const error of errors) {
          if (error.instancePath !== `/${encodePointerSegment(disc)}`) continue;
          const params: any = error.params ?? {};
          if (error.keyword === "const") accepted.add(params.allowedValue);
          if (error.keyword === "enum") (params.allowedValues ?? []).forEach((value: unknown) => accepted.add(value));
        }
      }
      const expected = [...accepted].sort();
      const received = data[disc];
      const pointer = `${basePath}${combinator.instancePath}/${encodePointerSegment(disc)}`;
      const diagnostic: IValidationDiagnostic = {
        severity: "error",
        code: "oneOf",
        path: pointer,
        readablePath: toReadablePath(pointer, root),
        message: `Valor inválido para "${disc}": ${describe(received)} não é um dos valores aceitos.`,
        expected,
        received,
      };
      const suggestion = closestMatch(received, expected);
      if (suggestion !== undefined) diagnostic.suggestion = suggestion;
      return [diagnostic];
    }

    if (matching.length === 1) return explainBranch(matching[0], combinator, root, basePath, compileBranch, data);
  }

  if (discriminators.size === 0) {
    // Sem discriminador (ex.: alternativas de `required`): o ramo com menos erros é o mais próximo.
    const sizes = branchErrors.map((errors) => errors.length);
    const smallest = Math.min(...sizes);
    const closest = branchErrors.filter((errors) => errors.length === smallest);
    if (closest.length === 1 && smallest > 0) {
      return explainBranch(closest[0], combinator, root, basePath, compileBranch, data);
    }
    const alternatives = branches
      .map((branch) => (Array.isArray(branch?.required) ? branch.required : undefined))
      .filter((required) => required !== undefined);
    const diagnostic = makeDiagnostic(combinator, root, basePath);
    if (alternatives.length === branches.length) {
      diagnostic.message = `O valor deve satisfazer exatamente uma das alternativas: ${alternatives.map((required) => `{ ${required.join(", ")} }`).join(" ou ")}.`;
      diagnostic.expected = alternatives;
    }
    return [diagnostic];
  }

  // Vários ramos compatíveis com o discriminador: o de menos erros.
  const candidates = branchErrors.filter((errors) => {
    const disc = [...discriminators];
    return !errors.some((error) => disc.some((property) => (error.keyword === "const" || error.keyword === "enum") && error.instancePath === `/${encodePointerSegment(property)}`));
  });
  const smallest = Math.min(...candidates.map((errors) => errors.length));
  const best = candidates.find((errors) => errors.length === smallest);
  return best ? explainBranch(best, combinator, root, basePath, compileBranch, data) : undefined;
};

const explainBranch = (
  errors: TAjvError[],
  combinator: TAjvError,
  root: unknown,
  basePath: string,
  compileBranch: TCompileBranch,
  _data: unknown,
): IValidationDiagnostic[] =>
  diagnoseErrors(errors, root, basePath + combinator.instancePath, compileBranch);

const diagnoseErrors = (
  errors: TAjvError[],
  root: unknown,
  basePath: string,
  compileBranch: TCompileBranch,
): IValidationDiagnostic[] => {
  const consumed = new Set<string>();
  const diagnostics: IValidationDiagnostic[] = [];
  const handled = new Set<TAjvError>();

  // Os combinadores externos vêm depois dos internos na lista do ajv: processar do fim para o início
  // deixa o externo consumir os erros dos ramos (inclusive os combinadores aninhados).
  for (let i = errors.length - 1; i >= 0; i--) {
    const error = errors[i];
    if (!isCombinator(error)) continue;
    if (consumed.has(signature(error))) continue;
    const explained = diagnoseCombinator(error, root, basePath, compileBranch, consumed);
    if (explained) {
      handled.add(error);
      diagnostics.push(...explained);
    }
  }

  for (const error of errors) {
    if (handled.has(error)) continue;
    if (consumed.has(signature(error))) continue;
    // `if` é só o resumo ("must match then/else schema"): os erros reais já vêm em separado.
    if (error.keyword === "if") continue;
    diagnostics.push(makeDiagnostic(error, root, basePath));
  }

  const seen = new Set<string>();
  return diagnostics.filter((diagnostic) => {
    const key = `${diagnostic.path}|${diagnostic.code}|${diagnostic.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/** Converte os erros crus do ajv (`allErrors` + `verbose`) em diagnósticos, um por erro real. */
export const diagnoseValidationErrors = (
  errors: ErrorObject[] | null | undefined,
  data: unknown,
  compileBranch: TCompileBranch,
): IValidationDiagnostic[] => {
  if (!errors || errors.length === 0) return [];
  const diagnostics = diagnoseErrors(errors as TAjvError[], data, "", compileBranch);
  return diagnostics.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
};

/** Aviso (checagem de referências) no mesmo formato dos erros. */
export const warningToDiagnostic = (message: string): IValidationDiagnostic => ({
  severity: "warning",
  code: "reference",
  path: "",
  readablePath: "(projeto)",
  message,
});

export const buildValidationReport = (
  errors: IValidationDiagnostic[],
  warnings: Array<string | IValidationDiagnostic>,
): IValidationReport => ({
  valid: errors.length === 0,
  errors,
  warnings: warnings.map((warning) => (typeof warning === "string" ? warningToDiagnostic(warning) : warning)),
});

/** Uma linha legível por diagnóstico, para o console. */
export const formatDiagnostic = (diagnostic: IValidationDiagnostic): string => {
  const parts = [`[${diagnostic.severity === "error" ? "erro" : "aviso"}] ${diagnostic.readablePath}: ${diagnostic.message}`];
  if (Array.isArray(diagnostic.expected) && diagnostic.expected.length > 0 && diagnostic.expected.length <= 40) {
    parts.push(`Aceitos: ${diagnostic.expected.map((value) => (typeof value === "string" ? value : JSON.stringify(value))).join(", ")}.`);
  }
  if (diagnostic.suggestion !== undefined) parts.push(`Sugestão: "${diagnostic.suggestion}".`);
  return parts.join(" ");
};
