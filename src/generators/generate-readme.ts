import type {
  GenerateReadmeResult,
  RepoAnalysis,
  SectionId
} from "../types/index.js";
import { SECTION_IDS } from "../types/index.js";
import { generateBadges } from "./generate-badges.js";
import {
  generateDevelopment,
  generateInstallation
} from "./generate-installation.js";
import {
  generateCliUsage,
  generateQuickStart,
  generateUsage
} from "./generate-usage.js";
import { generateStructure } from "./generate-structure.js";
import {
  bulletList,
  formatMarkdown,
  inlineCode,
  table,
  wrapManagedBlock
} from "../utils/markdown.js";
import { runScriptCommand } from "../utils/commands.js";

const SECTION_TITLES: Record<SectionId, string> = {
  badges: "",
  overview: "",
  why: "Why",
  features: "Features",
  "tech-stack": "Tech stack",
  installation: "Install",
  "quick-start": "Quick start",
  usage: "Usage",
  "cli-usage": "Command line",
  scripts: "Scripts",
  environment: "Environment variables",
  packages: "Packages",
  structure: "Project structure",
  development: "Development",
  "ci-cd": "Continuous integration",
  contributing: "Contributing",
  security: "Security",
  license: "License"
};

const LIVE_SECTIONS: SectionId[] = [
  "badges",
  "tech-stack",
  "scripts",
  "environment",
  "packages",
  "structure",
  "ci-cd"
];

export async function generateReadme(
  analysis: RepoAnalysis
): Promise<GenerateReadmeResult> {
  const parts = [`# ${analysis.config.title ?? analysis.metadata.title}`];
  const sections: SectionId[] = [];

  for (const id of analysis.config.sectionOrder) {
    const body = buildSection(id, analysis);

    if (body.length === 0) {
      continue;
    }

    sections.push(id);

    if (SECTION_TITLES[id]) {
      parts.push(`## ${SECTION_TITLES[id]}`);
    }

    parts.push(LIVE_SECTIONS.includes(id) ? wrapManagedBlock(id, body) : body);
  }

  return {
    content: await formatMarkdown(parts.join("\n\n")),
    sections,
    template: analysis.config.template
  };
}

export async function renderSection(
  id: SectionId,
  analysis: RepoAnalysis
): Promise<string> {
  return (await formatMarkdown(buildSection(id, analysis))).trim();
}

export function availableBlocks(analysis: RepoAnalysis): SectionId[] {
  return SECTION_IDS.filter(
    (id) => LIVE_SECTIONS.includes(id) && buildSection(id, analysis).length > 0
  );
}

function buildSection(id: SectionId, analysis: RepoAnalysis): string {
  if (!analysis.config.sections[id]) {
    return "";
  }

  switch (id) {
    case "badges":
      return generateBadges(analysis).join("\n");
    case "overview":
      return (
        analysis.config.customIntro ??
        (analysis.metadata.description ||
          "<!-- Say what this project does, and who it is for, in a sentence or two. -->")
      );
    case "why":
      return analysis.config.why ?? "";
    case "features":
      return bulletList(analysis.config.features);
    case "tech-stack":
      return bulletList(analysis.frameworks);
    case "installation":
      return generateInstallation(analysis);
    case "quick-start":
      return generateQuickStart(analysis);
    case "usage":
      return generateUsage(analysis);
    case "cli-usage":
      return generateCliUsage(analysis);
    case "scripts":
      return buildScripts(analysis);
    case "environment":
      return buildEnvironment(analysis);
    case "packages":
      return buildPackages(analysis);
    case "structure":
      return generateStructure(analysis.structure);
    case "development":
      return generateDevelopment(analysis);
    case "ci-cd":
      return buildCi(analysis);
    case "contributing":
      return analysis.detectedFiles.includes("CONTRIBUTING.md")
        ? "Contributions are welcome. [CONTRIBUTING.md](./CONTRIBUTING.md) explains how to set up the project and send a change."
        : "";
    case "security":
      return analysis.detectedFiles.includes("SECURITY.md")
        ? "Please report vulnerabilities privately, as described in [SECURITY.md](./SECURITY.md)."
        : "";
    case "license":
      return buildLicense(analysis);
  }
}

function buildScripts(analysis: RepoAnalysis): string {
  const names = analysis.scripts.map(({ name }) => name);
  const rows = analysis.scripts
    .filter(({ name, source }) => source === "Makefile" || !isHook(name, names))
    .map(({ name, command, description, source }) =>
      source === "Makefile"
        ? [inlineCode(command), description]
        : [
            inlineCode(runScriptCommand(analysis.packageManager, name)),
            inlineCode(command)
          ]
    );

  return rows.length === 0 ? "" : table(["Command", "What it runs"], rows);
}

function isHook(name: string, names: string[]): boolean {
  const base = /^(?:pre|post)(.+)$/.exec(name)?.[1];
  return (
    [
      "prepare",
      "install",
      "preinstall",
      "postinstall",
      "prepublishOnly",
      "prepack",
      "postpack"
    ].includes(name) ||
    (base !== undefined && names.includes(base))
  );
}

function buildEnvironment(analysis: RepoAnalysis): string {
  if (analysis.env.length === 0) {
    return "";
  }

  const rows = analysis.env.map(({ name, sample, description }) => [
    inlineCode(name),
    description,
    sample.length > 0 ? inlineCode(sample) : ""
  ]);

  return table(["Variable", "Description", "Example"], rows);
}

function buildPackages(analysis: RepoAnalysis): string {
  if (analysis.packages.length === 0) {
    return "";
  }

  const rows = analysis.packages.map(({ name, path, description }) => [
    `[${inlineCode(name)}](./${path})`,
    description
  ]);

  return table(["Package", "Description"], rows);
}

function buildCi(analysis: RepoAnalysis): string {
  return bulletList(
    analysis.ci.workflows.map(({ name, file, events }) => {
      const suffix = events.length > 0 ? ` runs on ${events.join(", ")}` : "";
      return `[${name}](./${file})${suffix}`;
    })
  );
}

function buildLicense(analysis: RepoAnalysis): string {
  const { spdx, source, file } = analysis.license;

  if (source === "unknown") {
    return "";
  }

  return file ? `[${spdx}](./${file})` : spdx;
}
