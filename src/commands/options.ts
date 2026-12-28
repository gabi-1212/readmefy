import { readdir } from "node:fs/promises";
import type { GenerateCommandOptions, ReadmefyConfig } from "../types/index.js";

export function buildConfigOverrides(
  options: GenerateCommandOptions
): Partial<ReadmefyConfig> & {
  badgesEnabled?: boolean;
} {
  return {
    ...(options.output === undefined ? {} : { output: options.output }),
    ...(options.template === undefined ? {} : { template: options.template }),
    ...(options.preserve === undefined ? {} : { preserve: options.preserve }),
    ...(options.badges === undefined ? {} : { badgesEnabled: options.badges })
  };
}

export async function findReadme(cwd: string, output: string): Promise<string> {
  if (output !== "README.md") {
    return output;
  }

  const entries = await readdir(cwd);
  return (
    entries.find((entry) => entry === output) ??
    entries.find((entry) => entry.toLowerCase() === "readme.md") ??
    output
  );
}
