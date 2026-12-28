import path from "node:path";
import type { RepoAnalysis } from "../types/index.js";

export function generateBadges(analysis: RepoAnalysis): string[] {
  const { badgeConfiguration } = analysis.config;

  if (!badgeConfiguration.enabled) {
    return [];
  }

  const badges: string[] = [];
  const packageName = analysis.packageManifest?.name;

  if (
    badgeConfiguration.npm &&
    packageName &&
    analysis.packageManifest?.private !== true &&
    (analysis.project.primary === "node-library" ||
      analysis.project.primary === "cli-tool")
  ) {
    badges.push(
      `[![npm](https://img.shields.io/npm/v/${packageName})](https://www.npmjs.com/package/${packageName})`
    );
  }

  const workflow = analysis.ci.workflows.find(
    ({ name, file, events }) =>
      /\b(?:ci|tests?|build|check)\b/i.test(`${name} ${path.basename(file)}`) &&
      events.includes("push")
  );

  if (badgeConfiguration.ci && analysis.repository && workflow) {
    const url = `${analysis.repository.url}/actions/workflows/${path.basename(workflow.file)}`;
    badges.push(`[![${workflow.name}](${url}/badge.svg)](${url})`);
  }

  if (badgeConfiguration.license && analysis.license.source !== "unknown") {
    const label = encodeURIComponent(
      analysis.license.spdx.replace(/-/g, "--").replace(/_/g, "__")
    );
    const image = `![License](https://img.shields.io/badge/license-${label}-blue)`;
    badges.push(
      analysis.license.file ? `[${image}](./${analysis.license.file})` : image
    );
  }

  return badges;
}
