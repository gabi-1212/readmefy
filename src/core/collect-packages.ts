import path from "node:path";
import fg from "fast-glob";
import { parse } from "yaml";
import type { PackageManifest, WorkspacePackage } from "../types/index.js";
import { readJsonFile, readTextIfExists } from "../utils/file.js";

export async function collectPackages(
  cwd: string,
  packageManifest: PackageManifest | null
): Promise<WorkspacePackage[]> {
  const globs = await workspaceGlobs(cwd, packageManifest);

  if (globs.length === 0) {
    return [];
  }

  const manifests = await fg(
    globs.map((glob) => {
      const negated = glob.startsWith("!");
      const pattern = glob.replace(/^!/, "").replace(/^\.\//, "");
      return `${negated ? "!" : ""}${pattern.replace(/\/$/, "")}/package.json`;
    }),
    { cwd, onlyFiles: true, ignore: ["**/node_modules/**"] }
  );
  const packages: WorkspacePackage[] = [];

  for (const file of manifests.sort((left, right) =>
    left.localeCompare(right)
  )) {
    const manifest = await readJsonFile<PackageManifest>(path.join(cwd, file));

    if (manifest?.name) {
      packages.push({
        name: manifest.name,
        description: manifest.description ?? "",
        path: path.posix.dirname(file),
        private: manifest.private ?? false
      });
    }
  }

  return packages;
}

async function workspaceGlobs(
  cwd: string,
  packageManifest: PackageManifest | null
): Promise<string[]> {
  const pnpm = await readTextIfExists(path.join(cwd, "pnpm-workspace.yaml"));
  const fromPnpm = pnpm
    ? (parse(pnpm) as { packages?: unknown } | null)?.packages
    : undefined;
  const workspaces = packageManifest?.workspaces;
  const fromManifest = Array.isArray(workspaces)
    ? workspaces
    : (workspaces as { packages?: unknown } | undefined)?.packages;

  return [fromPnpm, fromManifest]
    .flat()
    .filter((glob): glob is string => typeof glob === "string");
}
