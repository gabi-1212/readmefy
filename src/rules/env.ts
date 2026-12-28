import type { Rule } from "./types.js";

export const envRule: Rule = {
  id: "env",
  description: "Variables in .env.example that the README leaves out",
  check({ analysis, document, isReadme }) {
    if (!isReadme) {
      return [];
    }

    const mentions = analysis.env.map(({ name, source }) => ({
      name,
      source,
      line:
        document.lines.findIndex((text) =>
          new RegExp(`(?<![A-Za-z0-9_])${name}(?![A-Za-z0-9_])`).test(text)
        ) + 1
    }));
    const missing = mentions.filter(({ line }) => line === 0);

    if (missing.length === 0 || missing.length * 2 > mentions.length) {
      return [];
    }

    return [
      {
        line: Math.max(...mentions.map(({ line }) => line)),
        message: `The README covers the variables in ${missing[0]?.source ?? ""}, except ${missing.map(({ name }) => name).join(", ")}.`
      }
    ];
  }
};
