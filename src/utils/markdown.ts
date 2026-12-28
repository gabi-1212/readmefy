import prettier from "prettier";
import type { SectionId } from "../types/index.js";

export function wrapManagedBlock(id: SectionId, body: string): string {
  return [
    `<!-- readmefy:start:${id} -->`,
    "",
    body.trim(),
    "",
    `<!-- readmefy:end:${id} -->`
  ].join("\n");
}

export function inlineCode(value: string): string {
  const fence = value.includes("`") ? "``" : "`";
  const padding = value.includes("`") ? " " : "";
  return `${fence}${padding}${value}${padding}${fence}`;
}

export function codeFence(language: string, content: string): string {
  return ["```" + language, content.trimEnd(), "```"].join("\n");
}

export function bulletList(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

export function table(headers: string[], rows: string[][]): string {
  const headerRow = `| ${headers.join(" | ")} |`;
  const separator = `| ${headers.map(() => "---").join(" | ")} |`;
  const body = rows
    .map((row) => `| ${row.map(escapeCell).join(" | ")} |`)
    .join("\n");
  return [headerRow, separator, body].filter(Boolean).join("\n");
}

export async function formatMarkdown(markdown: string): Promise<string> {
  return prettier.format(markdown, {
    parser: "markdown",
    proseWrap: "preserve"
  });
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
}
