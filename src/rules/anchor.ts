import { resolveLink } from "../core/resolve-link.js";
import { closest } from "../utils/strings.js";
import type { Rule, RuleFinding } from "./types.js";

export const anchorRule: Rule = {
  id: "anchor",
  description: "Links to a heading that does not exist",
  async check({ analysis, document, files }) {
    const findings: RuleFinding[] = [];

    for (const { text, line } of document.links) {
      const target = resolveLink(text, document.file, analysis.repository);

      if (
        !target?.anchor ||
        !/\.(?:md|markdown)$/i.test(target.path) ||
        !(await files.exists(target.path))
      ) {
        continue;
      }

      const anchor = target.anchor.toLowerCase().replace(/^user-content-/, "");
      const linked = await files.document(target.path);

      if (
        !linked ||
        linked.anchors.has(anchor) ||
        ["top", "readme"].includes(anchor) ||
        /^l\d+/.test(anchor)
      ) {
        continue;
      }

      const similar = closest(anchor, [...linked.anchors]);
      findings.push({
        line,
        message: `${target.path} has no heading for #${target.anchor}.`,
        ...(similar ? { hint: `Did you mean #${similar}?` } : {})
      });
    }

    return findings;
  }
};
