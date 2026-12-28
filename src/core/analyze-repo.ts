import path from "node:path";
import fg from "fast-glob";
import { parse as parseToml } from "smol-toml";
import { templateDefinitions } from "../config/defaults.js";
import type {
  PackageManifest,
  ReadmefyConfig,
  RepoAnalysis,
  RepositoryCoordinates
} from "../types/index.js";
import { loadConfig } from "../config/load-config.js";
import { collectCI } from "./collect-ci.js";
import { collectCLI } from "./collect-cli.js";
import { collectEnv, ENV_FILES } from "./collect-env.js";
import { collectLicense } from "./collect-license.js";
import { collectPackages } from "./collect-packages.js";
import { collectPublicApi } from "./collect-public-api.js";
import { collectRuntime } from "./collect-runtime.js";
import {
  collectMakefile,
  collectScriptNames,
  collectScripts
} from "./collect-scripts.js";
import { collectStructure } from "./collect-structure.js";
import { detectFrameworks } from "./detect-frameworks.js";
import { detectPackageManager } from "./detect-package-manager.js";
import { detectProjectType } from "./detect-project-type.js";
import { pathExists, readJsonFile, readTextIfExists } from "../utils/file.js";

const ANALYSIS_PATTERNS = [
  "package.json",
  "tsconfig.json",
  "jsconfig.json",
  "next.config.*",
  "vite.config.*",
  "astro.config.*",
  "nuxt.config.*",
  "Dockerfile",
  "{docker-,}compose.{yml,yaml}",
  ".env.{example,sample,template,dist}",
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "pnpm-workspace.yaml",
  "turbo.json",
  "nx.json",
  "pyproject.toml",
  "requirements.txt",
  "Cargo.toml",
  "go.mod",
  "Makefile",
  ".github/workflows/*.{yml,yaml}",
  "CONTRIBUTING.md",
  "SECURITY.md",
  "LICENSE*",
  "[Rr][Ee][Aa][Dd][Mm][Ee].md"
] as const;

const IGNORES = [
  "**/node_modules/**",
  "**/dist/**",
  "**/build/**",
  "**/coverage/**",
  "**/.next/**",
  "**/.turbo/**",
  "**/.git/**"
];

export interface AnalyzeRepoOptions {
  cwd: string;
  configOverrides?: Partial<ReadmefyConfig> & {
    badgesEnabled?: boolean;
  };
}

export async function analyzeRepo(
  options: AnalyzeRepoOptions
): Promise<RepoAnalysis> {
  const cwd = path.resolve(options.cwd);
  const { config, configPath } = await loadConfig(
    options.configOverrides
      ? {
          cwd,
          overrides: options.configOverrides
        }
      : { cwd }
  );
  const detectedFiles: string[] = await fg([...ANALYSIS_PATTERNS], {
    cwd,
    dot: true,
    onlyFiles: true,
    unique: true,
    ignore: IGNORES
  });
  detectedFiles.sort((left, right) => left.localeCompare(right));
  const workflowFiles = detectedFiles.filter((file) =>
    file.startsWith(".github/workflows/")
  );
  const packageManifest = await readJsonFile<PackageManifest>(
    path.join(cwd, "package.json")
  );
  const packageManager = detectPackageManager({
    packageManifest,
    detectedFiles
  });
  const frameworks = detectFrameworks({
    packageManifest,
    detectedFiles
  });
  const cli = collectCLI(cwd, packageManifest);
  const packages = await collectPackages(cwd, packageManifest);
  const project = detectProjectType({
    packageManifest,
    detectedFiles,
    hasCli: cli.binName !== null
  });

  if (configPath === null && options.configOverrides?.template === undefined) {
    config.template = project.template;
    config.sectionOrder = templateDefinitions[project.template].sectionOrder;
  }

  const manifest = await collectManifest(cwd, packageManifest, detectedFiles);
  const metadata = {
    ...manifest.metadata,
    repositoryUrl: manifest.metadata.repositoryUrl || (await readOriginUrl(cwd))
  };
  const [
    scripts,
    scriptNames,
    makefile,
    env,
    structure,
    ci,
    license,
    publicApi
  ] = await Promise.all([
    collectScripts(cwd, packageManifest),
    collectScriptNames(cwd),
    collectMakefile(cwd),
    collectEnv(cwd),
    collectStructure(cwd, config),
    collectCI(cwd, workflowFiles),
    collectLicense(cwd, manifest.license),
    collectPublicApi(cwd, packageManifest)
  ]);
  const repository = parseRepositoryCoordinates(metadata.repositoryUrl);
  const warnings = collectWarnings({
    metadata,
    detectedFiles,
    envCount: env.length,
    license: license.source
  });

  return {
    cwd,
    detectedFiles,
    metadata,
    packageManifest,
    repository,
    project,
    frameworks,
    packageManager,
    scripts,
    scriptNames,
    makeTargets: makefile?.complete
      ? makefile.targets.map((target) => target.name)
      : null,
    packages,
    runtimes: collectRuntime(packageManifest, manifest.requiresPython),
    executables: manifest.executables,
    env,
    structure,
    ci,
    license,
    cli,
    publicApi,
    warnings,
    flags: {
      hasDocker: detectedFiles.includes("Dockerfile"),
      hasCompose: detectedFiles.some((file) => /compose\.ya?ml$/.test(file)),
      hasEnvExample: detectedFiles.some((file) => ENV_FILES.includes(file)),
      hasMakefile: makefile !== null
    },
    config
  };
}

interface ManifestInfo {
  metadata: RepoAnalysis["metadata"];
  license: string;
  requiresPython: string;
  executables: string[];
}

async function collectManifest(
  cwd: string,
  packageManifest: PackageManifest | null,
  detectedFiles: string[]
): Promise<ManifestInfo> {
  const base: ManifestInfo = {
    metadata: {
      title: path.basename(cwd),
      name: "",
      description: "",
      version: "",
      private: false,
      homepage: "",
      repositoryUrl: "",
      bugsUrl: ""
    },
    license: "",
    requiresPython: "",
    executables: []
  };

  if (packageManifest !== null) {
    const name = packageManifest.name ?? "";
    return {
      ...base,
      metadata: {
        title: name.split("/").at(-1) || base.metadata.title,
        name,
        description: packageManifest.description ?? "",
        version: packageManifest.version ?? "",
        private: packageManifest.private ?? false,
        homepage: packageManifest.homepage ?? "",
        repositoryUrl: extractRepositoryUrl(packageManifest.repository),
        bugsUrl: extractBugsUrl(packageManifest.bugs)
      },
      license: stringValue(packageManifest.license) ?? ""
    };
  }

  if (detectedFiles.includes("pyproject.toml")) {
    const parsed = await readToml(path.join(cwd, "pyproject.toml"));
    const project = tableValue(parsed.project);
    const poetry = tableValue(tableValue(parsed.tool).poetry);
    const urls = Object.entries(tableValue(project.urls));
    const name = stringValue(project.name) ?? stringValue(poetry.name) ?? "";

    return {
      metadata: {
        ...base.metadata,
        title: name || base.metadata.title,
        name,
        description:
          stringValue(project.description) ??
          stringValue(poetry.description) ??
          "",
        version:
          stringValue(project.version) ?? stringValue(poetry.version) ?? "",
        repositoryUrl:
          stringValue(poetry.repository) ??
          urls
            .filter(([key]) => /^(source|repository|github|code)/i.test(key))
            .map(([, value]) => stringValue(value))[0] ??
          ""
      },
      license:
        stringValue(project.license) ?? stringValue(poetry.license) ?? "",
      requiresPython:
        stringValue(project["requires-python"]) ??
        stringValue(tableValue(poetry.dependencies).python) ??
        "",
      executables: Object.keys({
        ...tableValue(project.scripts),
        ...tableValue(poetry.scripts)
      })
    };
  }

  if (detectedFiles.includes("Cargo.toml")) {
    const parsed = await readToml(path.join(cwd, "Cargo.toml"));
    const crate = tableValue(parsed.package);
    const name = stringValue(crate.name) ?? "";
    const binaries = Array.isArray(parsed.bin)
      ? parsed.bin.map((bin) => stringValue(tableValue(bin).name))
      : [];

    return {
      ...base,
      metadata: {
        ...base.metadata,
        title: name || base.metadata.title,
        name,
        description: stringValue(crate.description) ?? "",
        version: stringValue(crate.version) ?? "",
        homepage: stringValue(crate.homepage) ?? "",
        repositoryUrl: stringValue(crate.repository) ?? ""
      },
      license: stringValue(crate.license) ?? "",
      executables: [
        ...binaries.filter((binary) => binary !== null),
        ...(binaries.length === 0 &&
        name &&
        (await pathExists(path.join(cwd, "src/main.rs")))
          ? [name]
          : [])
      ]
    };
  }

  if (detectedFiles.includes("go.mod")) {
    const content = (await readTextIfExists(path.join(cwd, "go.mod"))) ?? "";
    const name = /^module\s+(\S+)/m.exec(content)?.[1] ?? "";
    const title = name
      .replace(/\/v\d+$/, "")
      .split("/")
      .at(-1);

    return {
      ...base,
      metadata: {
        ...base.metadata,
        title: title || base.metadata.title,
        name,
        repositoryUrl: name.startsWith("github.com/") ? `https://${name}` : ""
      },
      executables:
        title && (await pathExists(path.join(cwd, "main.go"))) ? [title] : []
    };
  }

  return base;
}

async function readToml(file: string): Promise<Record<string, unknown>> {
  return parseToml((await readTextIfExists(file)) ?? "");
}

async function readOriginUrl(cwd: string): Promise<string> {
  const gitConfig = await readTextIfExists(path.join(cwd, ".git/config"));
  const url =
    /\[remote "origin"\][^[]*?\burl\s*=\s*(\S+)/.exec(gitConfig ?? "")?.[1] ??
    "";

  return url.replace(/\/\/[^@/]+@/, "//");
}

function extractRepositoryUrl(repository: unknown): string {
  if (typeof repository === "string") {
    return repository;
  }

  if (repository && typeof repository === "object") {
    const value = (repository as { url?: unknown }).url;
    if (typeof value === "string") {
      return value;
    }
  }

  return "";
}

function extractBugsUrl(bugs: unknown): string {
  if (typeof bugs === "string") {
    return bugs;
  }

  if (bugs && typeof bugs === "object") {
    const value = (bugs as { url?: unknown }).url;
    if (typeof value === "string") {
      return value;
    }
  }

  return "";
}

function parseRepositoryCoordinates(
  repositoryUrl: string
): RepositoryCoordinates | null {
  const sanitized = repositoryUrl
    .replace(/^(?:github:)?([\w.-]+\/[\w.-]+)$/, "https://github.com/$1")
    .replace(/^git\+/, "")
    .replace(/^git@github.com:/, "https://github.com/")
    .replace(/\.git$/, "");
  const match = /github\.com\/([^/]+)\/([^/#]+)/.exec(sanitized);

  if (!match) {
    return null;
  }

  const owner = match[1];
  const repo = match[2];

  if (!owner || !repo) {
    return null;
  }

  return {
    owner,
    repo,
    url: `https://github.com/${owner}/${repo}`
  };
}

function collectWarnings(input: {
  metadata: RepoAnalysis["metadata"];
  detectedFiles: string[];
  envCount: number;
  license: string;
}): string[] {
  const warnings: string[] = [];

  if (input.metadata.description.length === 0) {
    warnings.push("No repository description was detected.");
  }

  if (input.license === "unknown") {
    warnings.push("No explicit license was detected.");
  }

  const envFile = input.detectedFiles.find((file) => ENV_FILES.includes(file));

  if (envFile && input.envCount === 0) {
    warnings.push(
      `${envFile} exists but no environment variables were parsed.`
    );
  }

  if (!input.detectedFiles.some((file) => /^readme\.md$/i.test(file))) {
    warnings.push("No README.md exists yet.");
  }

  return warnings;
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function tableValue(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}
