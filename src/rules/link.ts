import { resolveLink } from "../core/resolve-link.js";
import type { Rule, RuleFinding } from "./types.js";

export const linkRule: Rule = {
  id: "link",
  description: "Links and images that point to a file that does not exist",
  async check({ analysis, document, files }) {
    const findings: RuleFinding[] = [];

    for (const { text, line } of document.links) {
      const target = resolveLink(text, document.file, analysis.repository);

      if (target === null || (await files.exists(target.path))) {
        continue;
      }

      const similar = await files.similar(target.path);
      findings.push({
        line,
        message: `${target.path} does not exist.`,
        ...(similar ? { hint: `Did you mean ${similar}?` } : {})
      });
    }

    return findings;
  }
};
