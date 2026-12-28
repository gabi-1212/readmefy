import type { Rule } from "./types.js";

const INSTALL_PATTERN =
  /\b(?:npm (?:install|i|add)|pnpm (?:add|install|i)|yarn (?:global )?add|bun (?:add|install|i)) ([^;&|#`]+)/g;

export const installRule: Rule = {
  id: "install",
  description: "Install commands that leave out the scope of the package name",
  check({ analysis, document }) {
    const packageName = analysis.packageManifest?.name ?? "";
    const unscoped = packageName.split("/")[1];

    if (!unscoped) {
      return [];
    }

    return [
      ...document.codeSpans,
      ...document.fences.flatMap((fence) => fence.lines)
    ]
      .filter(({ text }) =>
        [...text.matchAll(INSTALL_PATTERN)].some((match) =>
          (match[1] ?? "")
            .split(/\s+/)
            .some((name) => name.replace(/@[^@]*$/, "") === unscoped)
        )
      )
      .map(({ line }) => ({
        line,
        message: `This installs "${unscoped}", but the package is called "${packageName}".`
      }));
  }
};
