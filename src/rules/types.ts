import type { RepoFiles } from "../core/repo-files.js";
import type {
  Finding,
  MarkdownDocument,
  RepoAnalysis,
  RuleId
} from "../types/index.js";

export interface RuleContext {
  analysis: RepoAnalysis;
  document: MarkdownDocument;
  files: RepoFiles;
  isReadme: boolean;
}

export type RuleFinding = Pick<Finding, "line" | "message" | "hint">;

export interface Rule {
  id: RuleId;
  description: string;
  check(context: RuleContext): RuleFinding[] | Promise<RuleFinding[]>;
}
