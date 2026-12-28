import type { RepoAnalysis } from "../types/index.js";
import { codeFence } from "../utils/markdown.js";
import { projectInstallCommand, runScriptCommand } from "../utils/commands.js";

export function generateInstallation(analysis: RepoAnalysis): string {
  const command = installCommand(analysis);
  return command === null ? "" : codeFence("bash", command);
}

export function generateDevelopment(analysis: RepoAnalysis): string {
  const commands = [...cloneCommands(analysis), ...setupCommands(analysis)];
  return commands.length === 0 ? "" : codeFence("bash", commands.join("\n"));
}

function installCommand(analysis: RepoAnalysis): string | null {
  const { name } = analysis.metadata;
  const isExecutable = analysis.executables.length > 0;

  if (name === "" || analysis.metadata.private) {
    return null;
  }

  switch (analysis.project.primary) {
    case "cli-tool":
      return `npm install --global ${name}`;
    case "node-library":
      return `npm install ${name}`;
    case "python-package":
      return `pip install ${name}`;
    case "rust-crate":
      return `cargo ${isExecutable ? "install" : "add"} ${name}`;
    case "go-module":
      return isExecutable ? `go install ${name}@latest` : `go get ${name}`;
    default:
      return null;
  }
}

function cloneCommands({ repository }: RepoAnalysis): string[] {
  return repository
    ? [`git clone ${repository.url}.git`, `cd ${repository.repo}`]
    : [];
}

function setupCommands(analysis: RepoAnalysis): string[] {
  if (analysis.packageManifest !== null) {
    const script = ["dev", "start", "test", "build"].find((name) =>
      analysis.scripts.some((entry) => entry.name === name)
    );

    return [
      projectInstallCommand(analysis.packageManager),
      ...(script ? [runScriptCommand(analysis.packageManager, script)] : [])
    ];
  }

  if (analysis.project.all.includes("python-package")) {
    return [
      "python -m venv .venv",
      "source .venv/bin/activate",
      analysis.detectedFiles.includes("pyproject.toml")
        ? "pip install -e ."
        : "pip install -r requirements.txt"
    ];
  }

  if (analysis.project.all.includes("rust-crate")) {
    return ["cargo test"];
  }

  if (analysis.project.all.includes("go-module")) {
    return ["go test ./..."];
  }

  return analysis.flags.hasCompose ? ["docker compose up --build"] : [];
}
