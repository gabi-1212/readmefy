import type { PackageManifest, RuntimeInfo } from "../types/index.js";

export function collectRuntime(
  packageManifest: PackageManifest | null,
  requiresPython: string
): RuntimeInfo[] {
  const runtimes: RuntimeInfo[] = [];
  const node = lowestVersion(packageManifest?.engines?.node ?? "");
  const python = lowestVersion(requiresPython);

  if (node) {
    runtimes.push({ name: "Node.js", minimum: node });
  }

  if (python) {
    runtimes.push({ name: "Python", minimum: python });
  }

  return runtimes;
}

export function compareVersions(left: string, right: string): number {
  const leftParts = left.split(".").map(Number);
  const rightParts = right.split(".").map(Number);

  for (
    let index = 0;
    index < Math.max(leftParts.length, rightParts.length);
    index += 1
  ) {
    const difference = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);

    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
}

function lowestVersion(range: string): string | null {
  const minimums = range
    .split("||")
    .map(
      (part) =>
        /(?:>=|\^|~=?|==|^)\s*v?(\d+(?:\.\d+)*)/.exec(part.trim())?.[1] ?? null
    );

  if (minimums.includes(null)) {
    return null;
  }

  return (minimums as string[]).sort(compareVersions)[0] ?? null;
}
