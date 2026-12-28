import { compareVersions } from "../core/collect-runtime.js";
import type { RuntimeInfo } from "../types/index.js";
import type { Rule } from "./types.js";

const NAMES: Record<RuntimeInfo["name"], string> = {
  "Node.js": "node(?:\\.?js)?",
  Python: "python"
};

export const runtimeRule: Rule = {
  id: "runtime",
  description: "Node.js or Python versions older than the project supports",
  check({ analysis, document }) {
    return analysis.runtimes.flatMap(({ name, minimum }) => {
      const pattern = new RegExp(
        `\\b${NAMES[name]}\\]?(?:\\([^)]*\\))?\\s*(?:version\\s*)?(>=|≥)?\\s*v?(\\d+(?:\\.\\d+)*)(?:\\.x)?\\s*(\\+|or (?:later|newer|higher|above|greater))?`,
        "gi"
      );
      const mentions = document.lines.flatMap((text, index) =>
        [...text.matchAll(pattern)].map((match) => ({
          line: index + 1,
          version: match[2] ?? "",
          isMinimum: Boolean(match[1] ?? match[3])
        }))
      );
      const isTooOld = (version: string) =>
        compareVersions(
          version,
          minimum.split(".").slice(0, version.split(".").length).join(".")
        ) < 0;

      if (
        mentions.some(({ version }) => compareVersions(version, minimum) >= 0)
      ) {
        return [];
      }

      return mentions
        .filter(({ isMinimum }) => isMinimum)
        .map(({ line, version }) => ({
          line,
          message: `This says ${name} ${version}, but the project needs ${minimum} or newer.`
        }));
    });
  }
};
