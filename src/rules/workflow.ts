import path from "node:path";
import { closest } from "../utils/strings.js";
import type { Rule } from "./types.js";

export const workflowRule: Rule = {
  id: "workflow",
  description: "CI badges for a workflow file that does not exist",
  async check({ analysis, document, files }) {
    const { repository, ci } = analysis;

    if (!repository) {
      return [];
    }

    const prefix =
      `github.com/${repository.owner}/${repository.repo}/actions/workflows/`.toLowerCase();
    const badges = document.links.flatMap(({ text, line }) => {
      const start = text.toLowerCase().indexOf(prefix);
      const name = text.slice(start + prefix.length).split(/[/?#]/)[0] ?? "";
      return start !== -1 && /\.ya?ml$/.test(name) ? [{ name, line }] : [];
    });
    const missing: typeof badges = [];

    for (const badge of badges) {
      if (!(await files.exists(`.github/workflows/${badge.name}`))) {
        missing.push(badge);
      }
    }

    return missing
      .filter(
        ({ name, line }, index) =>
          missing.findIndex(
            (other) => other.name === name && other.line === line
          ) === index
      )
      .map(({ name, line }) => {
        const similar = closest(
          name,
          ci.workflows.map(({ file }) => path.posix.basename(file))
        );
        return {
          line,
          message: `.github/workflows/${name} does not exist.`,
          ...(similar ? { hint: `Did you mean ${similar}?` } : {})
        };
      });
  }
};
