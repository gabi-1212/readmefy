import path from "node:path";
import fg from "fast-glob";
import type { PackageManifest, ScriptEntry } from "../types/index.js";
import { readJsonFile, readTextIfExists } from "../utils/file.js";
import { uniqueSorted } from "../utils/strings.js";

const MAKEFILES = ["Makefile", "makefile", "GNUmakefile"];

export interface MakefileInfo {
  targets: ScriptEntry[];
  complete: boolean;
}

export async function collectScripts(
  cwd: string,
  packageManifest: PackageManifest | null
): Promise<ScriptEntry[]> {
  const scripts: ScriptEntry[] = Object.entries(packageManifest?.scripts ?? {})
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, command]) => ({
      name,
      command,
      description: "",
      source: "package.json"
    }));
  const makefile = await collectMakefile(cwd);

  for (const target of makefile?.targets ?? []) {
    if (!scripts.some((script) => script.name === target.name)) {
      scripts.push(target);
    }
  }

  return scripts;
}

export async function collectScriptNames(cwd: string): Promise<string[]> {
  const manifests = await fg(["**/package.json"], {
    cwd,
    onlyFiles: true,
    ignore: ["**/node_modules/**"]
  });
  const names = await Promise.all(
    manifests.map(async (file) => {
      const manifest = await readJsonFile<PackageManifest>(
        path.join(cwd, file)
      ).catch(() => null);
      return Object.keys(manifest?.scripts ?? {});
    })
  );

  return uniqueSorted(names.flat());
}

export async function collectMakefile(
  cwd: string
): Promise<MakefileInfo | null> {
  for (const file of MAKEFILES) {
    const content = await readTextIfExists(path.join(cwd, file));

    if (content !== null) {
      return {
        targets: parseMakefile(content),
        complete: !/^-?include\s|^[^\s#:=]*[%$][^:=]*:(?!=)/m.test(content)
      };
    }
  }

  return null;
}

function parseMakefile(content: string): ScriptEntry[] {
  const targets: ScriptEntry[] = [];

  for (const line of content.split("\n")) {
    const match =
      /^(?!\.)([A-Za-z0-9_./-]+(?:\s+[A-Za-z0-9_./-]+)*)\s*::?(?!=)(?:[^#]*##\s*(.*))?/.exec(
        line
      );

    for (const name of match?.[1]?.split(/\s+/) ?? []) {
      if (!targets.some((target) => target.name === name)) {
        targets.push({
          name,
          command: `make ${name}`,
          description: match?.[2]?.trim() ?? "",
          source: "Makefile"
        });
      }
    }
  }

  return targets;
}
