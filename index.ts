#!/usr/bin/env node

import { tsProjectToJsonProject } from "./src/controllers/ts_project_to_json_project";
import { validateProjectJsonDiagnostics } from "./src/utils/json";
import { buildValidationReport, formatDiagnostic } from "./src/utils/validation-diagnostics";
import { checkListReferences } from "./src/utils/list-references";
import { checkFormReferences } from "./src/utils/form-references";
import { checkEndpointReferences } from "./src/utils/endpoint-references";
import { checkStoreReferences } from "./src/utils/store-references";
import { assertStoreDirectory } from "./src/utils/store-directory-references";
import { assertStorePaymentSplit } from "./src/utils/store-payment-split-references";
import { checkSupportMatrix } from "./src/utils/support-matrix";
import { assertCourierProject } from "./src/utils/courier-references";
import { assertTableOrdering } from "./src/utils/table-ordering-references";
import { assertWorkspaceAdministrator } from "./src/utils/workspace-signup-references";
import type { IProject } from "./src/interfaces/project.interface";
import * as fs from "fs";
import * as path from "path";

function isProjectObject(obj: any): obj is IProject {
  return obj && typeof obj === "object" && obj.id && obj.title && obj.skeleton;
}

async function main() {
  const rawArgs = process.argv.slice(2);
  const args: string[] = [];
  let reportPath: string | undefined;
  let strict = false;
  for (let i = 0; i < rawArgs.length; i++) {
    if (rawArgs[i] === "--report") {
      reportPath = rawArgs[++i];
      if (!reportPath) {
        console.error("--report precisa do caminho do arquivo JSON de saída.");
        process.exit(1);
      }
    } else if (rawArgs[i] === "--strict") {
      strict = true;
    } else if (rawArgs[i].startsWith("--report=")) {
      reportPath = rawArgs[i].slice("--report=".length);
    } else {
      args.push(rawArgs[i]);
    }
  }

  if (args.length === 0) {
    console.error(
      "Usage: bun index.ts <path-to-project-file> [output-json-path] [--report <report.json>] [--strict]",
    );
    console.error(
      "Example: bun index.ts ./src/examples/projects/movieBackoffice.ts ./rapidaObject.json",
    );
    process.exit(1);
  }

  const projectFilePath = path.resolve(args[0]);
  const outputPath = args[1] || "./rapidaObject.json";

  if (!fs.existsSync(projectFilePath)) {
    console.error(`File not found: ${projectFilePath}`);
    process.exit(1);
  }

  try {
    // Dynamically import the project module
    const module = await import(projectFilePath);

    let project: IProject | undefined;

    // 1. Check for default export
    if (module.default && isProjectObject(module.default)) {
      project = module.default;
    }
    // 2. Check for named export 'project'
    else if (module.project && isProjectObject(module.project)) {
      project = module.project;
    }
    // 3. Scan all exports and find the first valid project object
    else {
      const exportKeys = Object.keys(module);
      for (const key of exportKeys) {
        const exported = module[key];
        if (isProjectObject(exported)) {
          project = exported;
          console.info(`Using export "${key}" as project.`);
          break;
        }
      }
    }

    if (!project) {
      const availableExports = Object.keys(module).join(", ");
      console.error(`No valid project export found in ${projectFilePath}.`);
      console.error(`Available exports: ${availableExports || "none"}`);
      console.error("Expected an object with properties: id, title, skeleton");
      process.exit(1);
    }

    assertWorkspaceAdministrator(project.flows?.workspaceSignup?.administration?.callerId, project.backend);
    assertWorkspaceAdministrator(project.monetization?.administration?.callerId, project.backend, "monetization.administration.callerId");
    assertWorkspaceAdministrator(project.saasAdministration?.portfolio?.callerId, project.backend, "saasAdministration.portfolio.callerId");
    assertTableOrdering(project);
    assertStoreDirectory(project);
    assertStorePaymentSplit(project);
    assertCourierProject(project);

    // Generate JSON from project
    const jsonString = tsProjectToJsonProject(project, outputPath);
    const jsonObject = JSON.parse(jsonString);

    // Validate generated JSON against schema
    const { valid: isValid, errors } = validateProjectJsonDiagnostics(jsonObject, "project");
    // Referências a endpoint, coluna e módulo: avisam por padrão e viram erro com --strict.
    const semantic = isValid ? checkEndpointReferences(project, strict) : [];
    const warnings = isValid
      ? [...checkListReferences(project), ...checkFormReferences(project), ...checkStoreReferences(project), ...checkSupportMatrix(project), ...semantic.filter((item) => item.severity === "warning")]
      : [];
    const report = buildValidationReport([...errors, ...semantic.filter((item) => item.severity === "error")], warnings);
    if (reportPath) {
      fs.writeFileSync(path.resolve(reportPath), JSON.stringify(report, null, 2) + "\n");
      console.info(`Relatório de validação gravado em ${reportPath}.`);
    }
    if (!report.valid) {
      for (const diagnostic of report.errors) console.error(formatDiagnostic(diagnostic));
      console.error(`Generated JSON validation failed: ${report.errors.length} erro(s).`);
      process.exit(1);
    }
    console.info("Project JSON is valid");

    for (const warning of report.warnings) {
      console.warn("Aviso: " + (warning.code === "reference" ? warning.message : formatDiagnostic(warning)));
    }

    console.info("Project JSON successfully generated and validated.");
  } catch (error) {
    console.error("Error processing project:", error);
    process.exit(1);
  }
}

main();
