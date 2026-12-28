import { closest } from "../utils/strings.js";
import type { Rule } from "./types.js";

const IMPORT_PATTERN =
  /\b(?:import\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?{([^}]*)}\s*from\s*|(?:const|let|var)\s*{([^}]*)}\s*=\s*(?:await\s+import|require)\(\s*)["']([^"']+)["']/g;

export const importRule: Rule = {
  id: "import",
  description: "Code examples that import a name the package does not export",
  check({ analysis, document }) {
    const { publicApi } = analysis;
    const exported = [...publicApi.namedExports, ...publicApi.typeExports];

    if (!publicApi.complete || !analysis.packageManifest?.name) {
      return [];
    }

    return document.fences.flatMap((fence) => {
      const code = fence.lines.map(({ text }) => text).join("\n");

      return [...code.matchAll(IMPORT_PATTERN)]
        .filter((match) => match[3] === analysis.packageManifest?.name)
        .flatMap((match) =>
          (match[1] ?? match[2] ?? "")
            .replace(/\/\/.*$/gm, "")
            .split(",")
            .map((part) =>
              part
                .trim()
                .replace(/^type\s+/, "")
                .replace(/\s+as\s+[\s\S]*$|\s*[:=][\s\S]*$/, "")
            )
            .filter(
              (name) =>
                /^[\w$]+$/.test(name) &&
                name !== "default" &&
                !exported.includes(name)
            )
            .map((name) => {
              const similar = closest(name, exported);
              const offset = code
                .slice(0, code.indexOf(name, match.index))
                .split("\n").length;

              return {
                line: fence.line + offset,
                message: `"${match[3] ?? ""}" does not export ${name}.`,
                ...(similar ? { hint: `Did you mean ${similar}?` } : {})
              };
            })
        );
    });
  }
};
