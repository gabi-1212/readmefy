import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { onTestFinished } from "vitest";
import { runCheckCommand } from "../src/commands/check.js";
import type { Finding } from "../src/types/index.js";

export const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

export function examplePath(name: string): string {
  return path.join(projectRoot, "examples", name);
}

export async function createRepo(
  files: Record<string, string | object>
): Promise<string> {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "readmefy-"));
  onTestFinished(() => rm(cwd, { recursive: true, force: true }));

  for (const [file, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(cwd, file)), { recursive: true });
    await writeFile(
      path.join(cwd, file),
      typeof content === "string" ? content : JSON.stringify(content)
    );
  }

  return cwd;
}

export async function copyExample(name: string): Promise<string> {
  const cwd = await createRepo({});
  await cp(examplePath(name), cwd, { recursive: true });
  return cwd;
}

export async function check(
  files: Record<string, string | object>,
  targets: string[] = []
): Promise<Finding[]> {
  const cwd = await createRepo(files);
  return (await runCheckCommand({ cwd, files: targets })).findings;
}
