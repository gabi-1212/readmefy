export const SECTION_IDS = [
  "badges",
  "overview",
  "why",
  "features",
  "tech-stack",
  "installation",
  "quick-start",
  "usage",
  "cli-usage",
  "scripts",
  "environment",
  "packages",
  "structure",
  "development",
  "ci-cd",
  "contributing",
  "security",
  "license"
] as const;

export const RULE_IDS = [
  "anchor",
  "compose",
  "env",
  "import",
  "install",
  "license",
  "link",
  "runtime",
  "script",
  "stale",
  "workflow"
] as const;

export const TEMPLATE_NAMES = ["library", "app", "cli", "monorepo"] as const;

export const PROJECT_TYPES = [
  "node-library",
  "node-app",
  "next-app",
  "vite-app",
  "cli-tool",
  "monorepo",
  "python-package",
  "rust-crate",
  "go-module",
  "dockerized-service"
] as const;

export const PACKAGE_MANAGERS = [
  "npm",
  "pnpm",
  "yarn",
  "bun",
  "unknown"
] as const;

export type SectionId = (typeof SECTION_IDS)[number];
export type RuleId = (typeof RULE_IDS)[number];
export type TemplateName = (typeof TEMPLATE_NAMES)[number];
export type ProjectType = (typeof PROJECT_TYPES)[number];
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

export interface PackageManifest {
  name?: string;
  description?: string;
  version?: string;
  private?: boolean;
  packageManager?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  repository?:
    | string
    | {
        type?: string;
        url?: string;
        directory?: string;
      };
  bugs?:
    | string
    | {
        url?: string;
      };
  homepage?: string;
  license?: string;
  bin?: string | Record<string, string>;
  engines?: Record<string, string>;
  main?: string;
  module?: string;
  types?: string;
  exports?: unknown;
  workspaces?: unknown;
}

export interface RepositoryCoordinates {
  owner: string;
  repo: string;
  url: string;
}

export interface RepoMetadata {
  title: string;
  name: string;
  description: string;
  version: string;
  private: boolean;
  homepage: string;
  repositoryUrl: string;
  bugsUrl: string;
}

export interface ScriptEntry {
  name: string;
  command: string;
  description: string;
  source: "package.json" | "Makefile";
}

export interface EnvVariable {
  name: string;
  sample: string;
  required: boolean;
  description: string;
  source: string;
}

export interface StructureNode {
  name: string;
  path: string;
  type: "directory" | "file";
  children: StructureNode[];
}

export interface WorkflowInfo {
  name: string;
  file: string;
  events: string[];
}

export interface CIInfo {
  provider: "github-actions";
  workflows: WorkflowInfo[];
}

export interface LicenseInfo {
  spdx: string;
  source: "manifest" | "license-file" | "unknown";
  file?: string;
}

export interface CLIInfo {
  binName: string | null;
  commandPath: string | null;
  commands: string[];
  usageExamples: string[];
}

export interface PublicApiInfo {
  entryFile: string | null;
  namedExports: string[];
  typeExports: string[];
  hasDefaultExport: boolean;
  complete: boolean;
}

export interface WorkspacePackage {
  name: string;
  description: string;
  path: string;
  private: boolean;
}

export interface RuntimeInfo {
  name: "Node.js" | "Python";
  minimum: string;
}

export interface DetectedProject {
  primary: ProjectType;
  all: ProjectType[];
  template: TemplateName;
}

export interface AnalysisFlags {
  hasDocker: boolean;
  hasCompose: boolean;
  hasEnvExample: boolean;
  hasMakefile: boolean;
}

export interface BadgeConfig {
  enabled: boolean;
  npm: boolean;
  license: boolean;
  ci: boolean;
}

export interface StructureConfig {
  maxDepth: number;
  maxEntriesPerDirectory: number;
  include: string[];
  exclude: string[];
}

export interface ReadmefyConfig {
  title?: string;
  customIntro?: string;
  why?: string;
  features?: string[];
  template?: TemplateName;
  output?: string;
  preserve?: boolean;
  sectionOrder?: SectionId[];
  protectedSections?: SectionId[];
  sections?: Partial<Record<SectionId, boolean>>;
  badgeConfiguration?: Partial<BadgeConfig>;
  structure?: Partial<StructureConfig>;
  rules?: Partial<Record<RuleId, boolean>>;
}

export interface ResolvedConfig {
  title?: string;
  customIntro?: string;
  why?: string;
  features: string[];
  template: TemplateName;
  output: string;
  preserve: boolean;
  sectionOrder: SectionId[];
  protectedSections: SectionId[];
  sections: Record<SectionId, boolean>;
  badgeConfiguration: BadgeConfig;
  structure: StructureConfig;
  rules: Record<RuleId, boolean>;
}

export interface RepoAnalysis {
  cwd: string;
  detectedFiles: string[];
  metadata: RepoMetadata;
  packageManifest: PackageManifest | null;
  repository: RepositoryCoordinates | null;
  project: DetectedProject;
  frameworks: string[];
  packageManager: PackageManager;
  scripts: ScriptEntry[];
  scriptNames: string[];
  makeTargets: string[] | null;
  packages: WorkspacePackage[];
  runtimes: RuntimeInfo[];
  executables: string[];
  env: EnvVariable[];
  structure: StructureNode[];
  ci: CIInfo;
  license: LicenseInfo;
  cli: CLIInfo;
  publicApi: PublicApiInfo;
  warnings: string[];
  flags: AnalysisFlags;
  config: ResolvedConfig;
}

export interface MarkdownLine {
  text: string;
  line: number;
}

export interface MarkdownFence {
  language: string;
  line: number;
  lines: MarkdownLine[];
}

export interface MarkdownHeading extends MarkdownLine {
  level: number;
}

export interface MarkdownDocument {
  file: string;
  lines: string[];
  fences: MarkdownFence[];
  codeSpans: MarkdownLine[];
  links: MarkdownLine[];
  headings: MarkdownHeading[];
  anchors: Set<string>;
  ignoredLines: Set<number>;
}

export interface Finding {
  rule: RuleId;
  file: string;
  line: number;
  message: string;
  hint?: string;
}

export interface GenerateReadmeResult {
  content: string;
  sections: SectionId[];
  template: TemplateName;
}

export interface GenerateCommandOptions {
  cwd?: string;
  output?: string;
  force?: boolean;
  check?: boolean;
  json?: boolean;
  template?: TemplateName;
  badges?: boolean;
  preserve?: boolean;
  debug?: boolean;
}

export interface CheckCommandOptions extends GenerateCommandOptions {
  files?: string[];
}

export interface CheckResult {
  ok: boolean;
  files: string[];
  findings: Finding[];
}

export type GenerateStatus = "created" | "updated" | "unchanged" | "unmanaged";

export interface CommandResult {
  status: GenerateStatus;
  changed: boolean;
  outputPath: string;
  content: string;
  updatedSections: SectionId[];
  warnings: string[];
  projectType: ProjectType;
  template: TemplateName;
}
