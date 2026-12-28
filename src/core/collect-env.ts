import path from "node:path";
import type { EnvVariable } from "../types/index.js";
import { normalizePath } from "../utils/paths.js";
import { readTextIfExists } from "../utils/file.js";

export const ENV_FILES = [
  ".env.example",
  ".env.sample",
  ".env.template",
  ".env.dist"
];

export async function collectEnv(cwd: string): Promise<EnvVariable[]> {
  for (const file of ENV_FILES) {
    const envPath = path.join(cwd, file);
    const content = await readTextIfExists(envPath);

    if (content !== null) {
      return parseEnv(content, normalizePath(path.relative(cwd, envPath)));
    }
  }

  return [];
}

function parseEnv(content: string, source: string): EnvVariable[] {
  const variables: EnvVariable[] = [];
  let pendingDescription = "";

  for (const line of content.split("\n")) {
    if (line.trim().startsWith("#")) {
      pendingDescription = line.trim().replace(/^#\s?/, "");
      continue;
    }

    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(
      line.trim()
    );

    if (!match) {
      pendingDescription = "";
      continue;
    }

    const name = match[1] ?? "";
    const sample = match[2] ?? "";
    variables.push({
      name,
      sample,
      required: sample.length === 0,
      description: pendingDescription,
      source
    });
    pendingDescription = "";
  }

  return variables;
}
