import path from "node:path";
import { analyzeRepo } from "../core/analyze-repo.js";
import { availableBlocks } from "../generators/generate-readme.js";
import type { GenerateCommandOptions } from "../types/index.js";
import { buildConfigOverrides } from "./options.js";

export interface DoctorResult {
  cwd: string;
  title: string;
  projectType: string;
  template: string;
  packageManager: string;
  frameworks: string[];
  blocks: string[];
  warnings: string[];
  detectedFiles: string[];
}

export async function runDoctorCommand(
  options: GenerateCommandOptions
): Promise<DoctorResult> {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const analysis = await analyzeRepo({
    cwd,
    configOverrides: buildConfigOverrides(options)
  });

  return {
    cwd,
    title: analysis.metadata.title,
    projectType: analysis.project.primary,
    template: analysis.project.template,
    packageManager: analysis.packageManager,
    frameworks: analysis.frameworks,
    blocks: availableBlocks(analysis),
    warnings: analysis.warnings,
    detectedFiles: analysis.detectedFiles
  };
}
