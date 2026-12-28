import { findBlocks, isCurrent } from "../generators/update-readme.js";
import { renderSection } from "../generators/generate-readme.js";
import { SECTION_IDS } from "../types/index.js";
import { closest } from "../utils/strings.js";
import type { Rule, RuleFinding } from "./types.js";

export const staleRule: Rule = {
  id: "stale",
  description: "readmefy blocks that no longer match the repository",
  async check({ analysis, document }) {
    const findings: RuleFinding[] = [];

    for (const block of findBlocks(document.lines)) {
      const { id, name } = block;
      const line = block.start + 1;

      if (id === null) {
        const similar = closest(name, [...SECTION_IDS]);
        findings.push({
          line,
          message: `readmefy has no "${name}" block.`,
          ...(similar ? { hint: `Did you mean "${similar}"?` } : {})
        });
        continue;
      }

      if (block.end === null) {
        findings.push({
          line,
          message: `The "${id}" block is missing its readmefy:end:${id} marker.`
        });
        continue;
      }

      if (
        analysis.config.preserve &&
        analysis.config.protectedSections.includes(id)
      ) {
        continue;
      }

      const body = await renderSection(id, analysis);

      if (body !== "" && !(await isCurrent(document.lines, block, body))) {
        findings.push({
          line,
          message: `The "${id}" block is out of date.`,
          hint: "Run readmefy to update it."
        });
      }
    }

    return findings;
  }
};
