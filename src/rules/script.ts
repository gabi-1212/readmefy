import type { MarkdownDocument, MarkdownLine } from "../types/index.js";
import { closest, uniqueSorted } from "../utils/strings.js";
import type { Rule } from "./types.js";

const RUN_PATTERN =
  /(?:^|[\s;&|(`$])(npm|pnpm|yarn|bun) (?:run|run-script) ([A-Za-z0-9_@](?:[\w:.@/-]*\w)?)/g;
const SHORTHAND_PATTERN = /(?:^|[\s;&|(`$])(?:npm|pnpm|yarn) (test|start)\b/g;
const MAKE_PATTERN =
  /^\s*(?:\$ )?make ([A-Za-z0-9_][\w./-]*)(?=\s*(?:$|[;&|#]))/g;
const SHELL_LANGUAGES = [
  "",
  "bash",
  "cmd",
  "console",
  "fish",
  "powershell",
  "sh",
  "shell",
  "shell-session",
  "terminal",
  "zsh"
];
const SCRIPT_KEY_PATTERN = /"([\w:.@/-]+)"\s*:\s*"/g;

interface Command extends MarkdownLine {
  isRoot: boolean;
  isSpan: boolean;
}

export const scriptRule: Rule = {
  id: "script",
  description: "Commands that run a script or make target that does not exist",
  async check({ analysis, document, files }) {
    const documented = scriptsDefinedIn(document);
    const known = [...analysis.scriptNames, ...documented];
    const commands: Command[] = document.codeSpans.map((span) => ({
      ...span,
      isRoot: true,
      isSpan: true
    }));
    let elsewhere = 0;

    for (const fence of document.fences) {
      const section =
        document.headings.findLast(({ line }) => line < fence.line)?.line ?? 1;
      let isRoot = true;

      if (section === elsewhere || !SHELL_LANGUAGES.includes(fence.language)) {
        continue;
      }

      for (const line of fence.lines) {
        const directory = /\bcd ([\w./@-]+)/.exec(line.text)?.[1];

        if (
          directory &&
          directory !== analysis.repository?.repo &&
          directory !== analysis.metadata.title
        ) {
          if (directory.startsWith("/") || !(await files.exists(directory))) {
            elsewhere = section;
            break;
          }
          isRoot = false;
        }

        commands.push({ ...line, isRoot, isSpan: false });
      }
    }

    return commands.flatMap(({ text, line, isRoot, isSpan }) => {
      const scripts = [
        ...[...text.matchAll(RUN_PATTERN)].map((match) => match[2] ?? ""),
        ...(isSpan ? [] : [...text.matchAll(SHORTHAND_PATTERN)]).map(
          (match) => match[1] ?? ""
        )
      ].filter(
        (name) => !known.includes(name) && !/\.[cm]?[jt]sx?$/.test(name)
      );
      const targets = [...text.matchAll(MAKE_PATTERN)]
        .map((match) => match[1] ?? "")
        .filter((name) => !analysis.makeTargets?.includes(name));

      return [
        ...uniqueSorted(analysis.packageManifest ? scripts : []).map(
          (name) => ({
            line,
            message: `There is no "${name}" script in package.json.`,
            ...hint(closest(name, analysis.scriptNames))
          })
        ),
        ...uniqueSorted(isRoot && analysis.makeTargets ? targets : []).map(
          (name) => ({
            line,
            message: `There is no "${name}" target in the Makefile.`,
            ...hint(closest(name, analysis.makeTargets ?? []))
          })
        )
      ];
    });
  }
};

function scriptsDefinedIn(document: MarkdownDocument): string[] {
  return document.fences.flatMap((fence) =>
    fence.lines.flatMap(({ text }) =>
      [...text.matchAll(SCRIPT_KEY_PATTERN)].map((match) => match[1] ?? "")
    )
  );
}

function hint(match: string | null): { hint?: string } {
  return match ? { hint: `Did you mean "${match}"?` } : {};
}
