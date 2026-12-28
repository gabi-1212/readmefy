import type { RepoAnalysis } from "../types/index.js";
import { codeFence } from "../utils/markdown.js";
import { runScriptCommand } from "../utils/commands.js";

export function generateQuickStart(analysis: RepoAnalysis): string {
  const script = ["dev", "start", "preview"].find((name) =>
    analysis.scripts.some((entry) => entry.name === name)
  );

  if (script) {
    return codeFence("bash", runScriptCommand(analysis.packageManager, script));
  }

  return analysis.flags.hasCompose
    ? codeFence("bash", "docker compose up --build")
    : "";
}

export function generateUsage(analysis: RepoAnalysis): string {
  const { packageManifest, project, publicApi } = analysis;
  const name = analysis.metadata.name;

  if (analysis.cli.binName !== null) {
    return generateCliUsage(analysis);
  }

  if (analysis.executables.length > 0) {
    return codeFence(
      "bash",
      analysis.executables.map((command) => `${command} --help`).join("\n")
    );
  }

  if (project.primary === "node-library" && !packageManifest?.private) {
    if (publicApi.namedExports.length > 0) {
      const imports = publicApi.namedExports.slice(0, 3).join(", ");
      return codeFence("ts", `import { ${imports} } from "${name}";`);
    }

    if (publicApi.hasDefaultExport) {
      const identifier = analysis.metadata.title.replace(
        /[^A-Za-z0-9]+(.)?/g,
        (_match, letter: string | undefined) => letter?.toUpperCase() ?? ""
      );
      return codeFence("ts", `import ${identifier} from "${name}";`);
    }
  }

  return "";
}

export function generateCliUsage(analysis: RepoAnalysis): string {
  return analysis.cli.usageExamples.length === 0
    ? ""
    : codeFence("bash", analysis.cli.usageExamples.join("\n"));
}
