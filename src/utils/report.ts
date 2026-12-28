import path from "node:path";
import type { CheckResult, Finding } from "../types/index.js";

export function formatReport(result: CheckResult, color: boolean): string {
  const paint = (code: number, text: string) =>
    color ? `\u001b[${code}m${text}\u001b[0m` : text;
  const names = result.files.join(", ");

  if (result.ok) {
    return `${paint(32, "✓")} ${names} ${result.files.length === 1 ? "matches" : "match"} the repository.`;
  }

  const files = [...new Set(result.findings.map(({ file }) => file))];
  const sections = files.map((file) => {
    const findings = result.findings.filter((finding) => finding.file === file);
    const width = Math.max(...findings.map(({ line }) => `${line}`.length));

    return [
      paint(1, file),
      ...findings.flatMap(({ line, message, hint, rule }) => [
        `  ${paint(33, `${line}`.padStart(width))}  ${message} ${paint(2, rule)}`,
        ...(hint ? [`  ${" ".repeat(width)}  ${paint(36, hint)}`] : [])
      ])
    ].join("\n");
  });
  const count = result.findings.length;

  return [
    ...sections,
    paint(31, `✗ ${count} problem${count === 1 ? "" : "s"}`)
  ].join("\n\n");
}

export function formatAnnotations(
  findings: Finding[],
  directory: string
): string {
  return findings
    .map(({ file, line, message, hint, rule }) => {
      const target = path.posix.join(directory, file);
      const text = [message, hint].filter(Boolean).join(" ");
      return `::error file=${escapeProperty(target)},line=${line},title=readmefy ${rule}::${escapeData(text)}`;
    })
    .join("\n");
}

function escapeData(value: string): string {
  return value.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
}

function escapeProperty(value: string): string {
  return escapeData(value).replace(/:/g, "%3A").replace(/,/g, "%2C");
}
