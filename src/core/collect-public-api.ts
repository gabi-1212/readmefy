import path from "node:path";
import type { PackageManifest, PublicApiInfo } from "../types/index.js";
import { pathExists, readTextIfExists } from "../utils/file.js";
import { normalizePath } from "../utils/paths.js";

const ENTRY_CANDIDATES = [
  "src/index.ts",
  "src/index.tsx",
  "src/index.js",
  "src/index.mjs",
  "source/index.ts",
  "source/index.js",
  "lib/index.ts",
  "lib/index.js",
  "index.ts",
  "index.js"
];

const DECLARATION_PATTERN =
  /^\s*export\s+(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(const\s+enum|const|let|var|function\*?|class|type|interface|enum|namespace)\s+([A-Za-z0-9_$]+)/gm;

interface ModuleExports {
  values: Set<string>;
  types: Set<string>;
  complete: boolean;
}

export async function collectPublicApi(
  cwd: string,
  packageManifest: PackageManifest | null
): Promise<PublicApiInfo> {
  const candidates = [
    normalizeEntry(packageManifest?.types),
    normalizeEntry(packageManifest?.module),
    normalizeEntry(packageManifest?.main),
    ...ENTRY_CANDIDATES
  ].filter((candidate): candidate is string => candidate !== null);

  const entryFile = await findFirstExisting(cwd, candidates);

  if (entryFile === null) {
    return {
      entryFile: null,
      namedExports: [],
      typeExports: [],
      hasDefaultExport: false,
      complete: false
    };
  }

  const content = (await readTextIfExists(path.join(cwd, entryFile))) ?? "";
  const { values, types, complete } = await readExports(
    path.join(cwd, entryFile),
    new Set()
  );
  const hasDefaultExport =
    /^\s*export\s+default\b/m.test(content) || values.delete("default");

  return {
    entryFile,
    namedExports: sorted(values),
    typeExports: sorted(types),
    hasDefaultExport,
    complete: complete && (values.size > 0 || hasDefaultExport)
  };
}

function normalizeEntry(value: string | undefined): string | null {
  if (!value || value.endsWith(".d.ts")) {
    return null;
  }

  return value;
}

async function findFirstExisting(
  cwd: string,
  candidates: string[]
): Promise<string | null> {
  for (const candidate of candidates) {
    const normalized = normalizePath(candidate);
    if (
      path.extname(normalized) !== "" &&
      (await pathExists(path.join(cwd, normalized)))
    ) {
      return normalized;
    }
  }

  return null;
}

async function readExports(
  file: string,
  seen: Set<string>
): Promise<ModuleExports> {
  const result: ModuleExports = {
    values: new Set(),
    types: new Set(),
    complete: true
  };

  if (seen.has(file)) {
    return result;
  }

  seen.add(file);

  const content = ((await readTextIfExists(file)) ?? "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");

  if (/\bmodule\.exports\b|^\s*exports\.\w+/m.test(content)) {
    result.complete = false;
  }

  if (/^\s*export\s+(?:const|let|var)\s*[{[]/m.test(content)) {
    result.complete = false;
  }

  for (const match of content.matchAll(DECLARATION_PATTERN)) {
    const isType = match[1] === "type" || match[1] === "interface";
    (isType ? result.types : result.values).add(match[2] ?? "");
  }

  for (const match of content.matchAll(
    /\bexport\s+(type\s+)?{\s*([^}]*?)\s*}/g
  )) {
    for (const part of (match[2] ?? "").split(",")) {
      const specifier = part.trim();
      const isType = Boolean(match[1]) || specifier.startsWith("type ");
      const name = specifier.split(/\s+as\s+/).at(-1) ?? "";
      const cleaned = name.replace(/^type\s+/, "").trim();
      if (cleaned.length > 0) {
        (isType ? result.types : result.values).add(cleaned);
      }
    }
  }

  for (const match of content.matchAll(
    /\bexport\s+(?:type\s+)?\*\s+(?:as\s+([A-Za-z0-9_$]+)\s+)?from\s+["']([^"']+)["']/g
  )) {
    if (match[1]) {
      result.values.add(match[1]);
      continue;
    }

    const target = await resolveModule(file, match[2] ?? "");

    if (target === null) {
      result.complete = false;
      continue;
    }

    const nested = await readExports(target, seen);
    nested.values.delete("default");
    nested.values.forEach((name) => result.values.add(name));
    nested.types.forEach((name) => result.types.add(name));
    result.complete &&= nested.complete;
  }

  return result;
}

async function resolveModule(
  from: string,
  specifier: string
): Promise<string | null> {
  if (!specifier.startsWith(".")) {
    return null;
  }

  const base = path.resolve(path.dirname(from), specifier);
  const stem = base.replace(/\.[cm]?jsx?$/, "");

  for (const candidate of [
    `${stem}.ts`,
    `${stem}.tsx`,
    `${stem}.mts`,
    `${stem}.js`,
    `${stem}.mjs`,
    path.join(base, "index.ts"),
    path.join(base, "index.js"),
    base
  ]) {
    if (path.extname(candidate) !== "" && (await pathExists(candidate))) {
      return candidate;
    }
  }

  return null;
}

function sorted(names: Set<string>): string[] {
  return [...names].sort((left, right) => left.localeCompare(right));
}
