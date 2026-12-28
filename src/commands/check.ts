import path from "node:path";
import fg from "fast-glob";
import { analyzeRepo } from "../core/analyze-repo.js";
import { RepoFiles } from "../core/repo-files.js";
import { checkDocument } from "../rules/index.js";
import type {
  CheckCommandOptions,
  CheckResult,
  Finding
} from "../types/index.js";
import { normalizePath } from "../utils/paths.js";
import { buildConfigOverrides, findReadme } from "./options.js";

export async function runCheckCommand(
  options: CheckCommandOptions
): Promise<CheckResult> {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const analysis = await analyzeRepo({
    cwd,
    configOverrides: buildConfigOverrides(options)
  });
  const files = await resolveFiles(
    cwd,
    options.files?.length
      ? options.files
      : [await findReadme(cwd, analysis.config.output)]
  );
  const repoFiles = new RepoFiles(cwd);
  const findings: Finding[] = [];

  for (const file of files) {
    findings.push(...(await checkDocument(file, analysis, repoFiles)));
  }

  return { ok: findings.length === 0, files, findings };
}

async function resolveFiles(cwd: string, inputs: string[]): Promise<string[]> {
  const files = await Promise.all(
    inputs.map(async (input) => {
      if (fg.isDynamicPattern(input)) {
        const matches = await fg(input, {
          cwd,
          dot: true,
          ignore: ["**/node_modules/**"]
        });
        return matches.sort((left, right) => left.localeCompare(right));
      }

      const relative = normalizePath(
        path.relative(cwd, path.resolve(cwd, input))
      );

      if (relative.startsWith("..")) {
        throw new Error(`${input} is outside ${cwd}.`);
      }

      return [relative];
    })
  );

  return [...new Set(files.flat())];
}
