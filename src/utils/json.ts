import * as fs from "fs";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { schemasPath } from "./path";
import {
  diagnoseValidationErrors,
  formatDiagnostic,
  type IValidationDiagnostic,
} from "./validation-diagnostics";

// `allErrors` reporta todos os erros numa rodada; `verbose` traz o dado e o schema de cada erro,
// que o diagnóstico usa para separar o ramo certo de um `oneOf`.
const ajv = new Ajv({ strict: false, allErrors: true, verbose: true });
addFormats(ajv); // Add formats like "date", "email", etc.

const addedSchemas = new Set<string>();

const getJsonFile = (filePath: string): any => {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error: any) {
    console.error(`Error reading file from path: ${filePath}`, error);
    return null;
  }
};

const compileBranch = (branch: any) => {
  try {
    if (isRefOnly(branch)) return ajv.getSchema(branch.$ref) ?? ajv.compile(branch);
    return ajv.compile(branch);
  } catch {
    return undefined;
  }
};

const isRefOnly = (branch: any): boolean =>
  typeof branch === "object" && branch !== null && typeof branch.$ref === "string" && Object.keys(branch).length === 1;

/**
 * Valida o projeto e devolve um diagnóstico por erro real (todos numa rodada, com `path`,
 * `readablePath` com os ids, `expected`, `received` e `suggestion`).
 */
const validateProjectJsonDiagnostics = (
  jsonProjectInstance: any,
  jsonSchemaName: string,
): { valid: boolean; errors: IValidationDiagnostic[] } => {
  const jsonSchemaInstance = getJsonFile(`${schemasPath}/${jsonSchemaName}.schema.json`);
  if (!jsonSchemaInstance) {
    throw new Error(`Schema ${jsonSchemaName} not found`);
  }

  const refs: string[] = [];
  groupJsonSchemaRefs(jsonSchemaInstance, refs);
  if (refs.length > 0) {
    addRefsToSchema(refs);
  }

  // Repetir a validação no mesmo processo não pode recompilar (o ajv recusa `$id` repetido).
  const schemaId: string | undefined = jsonSchemaInstance.$id;
  const validate = (schemaId && ajv.getSchema(schemaId)) || ajv.compile(jsonSchemaInstance);
  if (validate(jsonProjectInstance)) {
    return { valid: true, errors: [] };
  }
  return {
    valid: false,
    errors: diagnoseValidationErrors(validate.errors, jsonProjectInstance, compileBranch),
  };
};

const validateProjectJson = (
  jsonProjectInstance: any,   // agora espera-se um objeto JS
  jsonSchemaName: string
): boolean => {
  try {
    const { valid, errors } = validateProjectJsonDiagnostics(jsonProjectInstance, jsonSchemaName);
    if (!valid) {
      for (const diagnostic of errors) {
        console.error(formatDiagnostic(diagnostic));
      }
      return false;
    }
    console.info("Project JSON is valid");
    return true;
  } catch (error: any) {
    console.error(error);
    return false;
  }
};

const groupJsonSchemaRefs = (obj: any, refs: string[]): void => {
  if (typeof obj === "object" && obj !== null) {
    if (Array.isArray(obj)) {
      for (const item of obj) {
        groupJsonSchemaRefs(item, refs);
      }
    } else {
      for (const key in obj) {
        if (key === "$ref" && typeof obj[key] === "string") {
          refs.push(obj[key]);
        } else {
          groupJsonSchemaRefs(obj[key], refs);
        }
      }
    }
  }
};

const addRefsToSchema = (refs: string[]) => {
  const newRefs: string[] = [];

  refs.forEach((ref) => {
    const refContent = getJsonFile(`${schemasPath}/${ref}`);

    if (!addedSchemas.has(ref)) {
      groupJsonSchemaRefs(refContent, newRefs);

      if (refContent) {
        ajv.addSchema(refContent, refContent["$id"]);
        addedSchemas.add(ref);
      } else {
        throw new Error(`Referenced schema ${ref} not found`);
      }
    }
  });

  if (newRefs.length > 0) {
    addRefsToSchema(newRefs);
  }
};

export { getJsonFile, validateProjectJson, validateProjectJsonDiagnostics };
export type { IValidationDiagnostic };
