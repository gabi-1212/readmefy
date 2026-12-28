import path from "node:path";
import { analyzeRepo } from "../core/analyze-repo.js";
import { defaultConfig } from "../config/defaults.js";
import type { GenerateCommandOptions, ReadmefyConfig } from "../types/index.js";
import { pathExists, writeTextFile } from "../utils/file.js";
import { buildConfigOverrides } from "./options.js";

export interface InitCommandResult {
  created: boolean;
  outputPath: string;
  template: string;
}

export async function runInitCommand(
  options: GenerateCommandOptions
): Promise<InitCommandResult> {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const outputPath = path.join(cwd, "readmefy.config.json");

  if ((await pathExists(outputPath)) && !options.force) {
    return {
      created: false,
      outputPath,
      template: "existing"
    };
  }

  const analysis = await analyzeRepo({
    cwd,
    configOverrides: buildConfigOverrides(options)
  });

  const config: ReadmefyConfig = {
    template: options.template ?? analysis.project.template,
    rules: defaultConfig.rules
  };

  await writeTextFile(outputPath, `${JSON.stringify(config, null, 2)}\n`);

  return {
    created: true,
    outputPath,
    template: config.template ?? analysis.project.template
  };
}
