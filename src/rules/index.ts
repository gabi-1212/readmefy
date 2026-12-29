import type { RepoFiles } from "../core/repo-files.js";
import type { Finding, RepoAnalysis } from "../types/index.js";
import { anchorRule } from "./anchor.js";
import { composeRule } from "./compose.js";
import { envRule } from "./env.js";
import { importRule } from "./import.js";
import { installRule } from "./install.js";
import { licenseRule } from "./license.js";
import { linkRule } from "./link.js";
import { runtimeRule } from "./runtime.js";
import { scriptRule } from "./script.js";
import { staleRule } from "./stale.js";
import type { Rule } from "./types.js";
import { workflowRule } from "./workflow.js";

export const rules: Rule[] = [
  scriptRule,
  composeRule,
  linkRule,
  anchorRule,
  importRule,
  installRule,
  envRule,
  runtimeRule,
  licenseRule,
  workflowRule,
  staleRule
];

export async function checkDocument(
  file: string,
  analysis: RepoAnalysis,
  files: RepoFiles
): Promise<Finding[]> {
  const document = await files.document(file);

  if (document === null) {
    throw new Error(`${file} was not found in ${analysis.cwd}.`);
  }

  const findings: Finding[] = [];

  for (const rule of rules) {
    if (!analysis.config.rules[rule.id]) {
      continue;
    }

    const results = await rule.check({
      analysis,
      document,
      files,
      isReadme: /^readme\.md$/i.test(file)
    });
    findings.push(
      ...results
        .filter(({ line }) => !document.ignoredLines.has(line))
        .map((result) => ({ rule: rule.id, file, ...result }))
    );
  }

  return mergeRepeated(findings).sort((left, right) => left.line - right.line);
}

function mergeRepeated(findings: Finding[]): Finding[] {
  const groups = new Map<string, Finding[]>();

  for (const finding of findings) {
    const key = `${finding.rule} ${finding.message}`;
    groups.set(key, [...(groups.get(key) ?? []), finding]);
  }

  return [...groups.values()].flatMap(([first, ...others]) =>
    first
      ? [
          {
            ...first,
            message:
              others.length === 0
                ? first.message
                : `${first.message} (and ${others.length} more like it)`
          }
        ]
      : []
  );
}
