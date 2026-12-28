import path from "node:path";
import type { RepositoryCoordinates } from "../types/index.js";
import { normalizePath } from "../utils/paths.js";

export interface LinkTarget {
  path: string;
  anchor: string;
}

export function resolveLink(
  target: string,
  file: string,
  repository: RepositoryCoordinates | null
): LinkTarget | null {
  const local = repository ? stripRepositoryUrl(target, repository) : target;

  if (/^[a-z][a-z0-9+.-]*:|^\/\/|[{}$]/i.test(local)) {
    return null;
  }

  const [withoutAnchor = "", anchor = ""] = local.split("#");
  const relative = decode(withoutAnchor.split("?")[0] ?? "");

  if (relative === "") {
    return { path: file, anchor: decode(anchor) };
  }

  const resolved = normalizePath(
    relative.startsWith("/")
      ? path.normalize(relative.slice(1))
      : path.join(path.dirname(file), relative)
  );

  return resolved.startsWith("..")
    ? null
    : { path: resolved, anchor: decode(anchor) };
}

function stripRepositoryUrl(
  target: string,
  { owner, repo }: RepositoryCoordinates
): string {
  const branch = "(?:HEAD|main|master)";
  const name = `${escape(owner)}/${escape(repo)}`;

  return target.replace(
    new RegExp(
      `^https?://(?:(?:www\\.)?github\\.com/${name}/(?:blob|tree|raw)|raw\\.githubusercontent\\.com/${name})/${branch}/`,
      "i"
    ),
    "/"
  );
}

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
