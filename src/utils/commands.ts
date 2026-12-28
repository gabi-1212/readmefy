import type { PackageManager } from "../types/index.js";

export function projectInstallCommand(packageManager: PackageManager): string {
  switch (packageManager) {
    case "pnpm":
      return "pnpm install";
    case "yarn":
      return "yarn install";
    case "bun":
      return "bun install";
    case "npm":
    case "unknown":
    default:
      return "npm install";
  }
}

export function runScriptCommand(
  packageManager: PackageManager,
  scriptName: string
): string {
  switch (packageManager) {
    case "pnpm":
      return `pnpm ${scriptName}`;
    case "yarn":
      return `yarn ${scriptName}`;
    case "bun":
      return `bun run ${scriptName}`;
    case "npm":
    case "unknown":
    default:
      return scriptName === "test" || scriptName === "start"
        ? `npm ${scriptName}`
        : `npm run ${scriptName}`;
  }
}
