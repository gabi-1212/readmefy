import path from "node:path";
import type { CommandResult, GenerateCommandOptions } from "../types/index.js";
import { analyzeRepo } from "../core/analyze-repo.js";
import {
  generateReadme,
  renderSection
} from "../generators/generate-readme.js";
import { updateReadme } from "../generators/update-readme.js";
import { readTextIfExists, writeTextFile } from "../utils/file.js";
import { resolveOutputPath } from "../utils/paths.js";
import { buildConfigOverrides, findReadme } from "./options.js";

export async function runGenerateCommand(
  options: GenerateCommandOptions
): Promise<CommandResult> {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const analysis = await analyzeRepo({
    cwd,
    configOverrides: buildConfigOverrides(options)
  });
  const { config } = analysis;
  const outputPath = resolveOutputPath(
    cwd,
    await findReadme(cwd, config.output)
  );
  const existing = await readTextIfExists(outputPath);
  const base = {
    outputPath,
    warnings: analysis.warnings,
    projectType: analysis.project.primary,
    template: config.template
  };

  if (existing === null || options.force) {
    const { content, sections } = await generateReadme(analysis);
    await writeTextFile(outputPath, content);
    return {
      ...base,
      status: "created",
      changed: content !== existing,
      content,
      updatedSections: sections
    };
  }

  const { content, blocks, updatedSections } = await updateReadme({
    existing,
    protectedSections: config.preserve ? config.protectedSections : [],
    render: (id) => renderSection(id, analysis)
  });
  const changed = updatedSections.length > 0;

  if (changed) {
    await writeTextFile(outputPath, content);
  }

  return {
    ...base,
    status:
      blocks.length === 0 ? "unmanaged" : changed ? "updated" : "unchanged",
    changed,
    content,
    updatedSections
  };
}
