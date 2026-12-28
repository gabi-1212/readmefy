import type { MarkdownDocument } from "../types/index.js";

const FENCE_PATTERN =
  /^((?:\s*>)*\s*(?:(?:[-*+]|\d+[.)])\s+)?)(`{3,}|~{3,})\s*([^\s`{]*)/;
const CODE_SPAN_PATTERN = /(`+)(?!`)(.+?)(?<!`)\1(?!`)/g;
const INLINE_LINK_PATTERN =
  /\]\(\s*<?((?:[^()\s<>]|\([^()\s]*\))+)>?(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
const LINK_DEFINITION_PATTERN = /^\s{0,3}\[(?!\^)[^\]]+\]:\s*<?([^\s>]+)>?/;
const HTML_LINK_PATTERN = /\b(?:href|src)\s*=\s*["']([^"']+)["']/gi;
const HTML_ANCHOR_PATTERN = /\b(?:id|name)\s*=\s*["']([^"']+)["']/gi;
const GENERATED_LIST_PATTERN = /<!--\s*ALL-CONTRIBUTORS-LIST:(START|END)/;
const IGNORE_PATTERN = /<!--\s*readmefy-ignore\s*-->/;

export function parseMarkdown(file: string, content: string): MarkdownDocument {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const document: MarkdownDocument = {
    file,
    lines,
    fences: [],
    codeSpans: [],
    links: [],
    headings: [],
    anchors: new Set(),
    ignoredLines: new Set()
  };
  const slugCounts = new Map<string, number>();
  let index = lines[0] === "---" ? lines.indexOf("---", 1) + 1 : 0;
  let inComment = false;
  let ignoring: "pending" | "active" | null = null;

  const addHeading = (raw: string, level: number, line: number) => {
    const slug = slugify(raw);
    const count = slugCounts.get(slug) ?? 0;
    slugCounts.set(slug, count + 1);
    for (const name of [slug, slug.replace(/^-+|-+$/g, "")]) {
      document.anchors.add(count === 0 ? name : `${name}-${count}`);
    }
    document.headings.push({ text: headingText(raw).trim(), level, line });
  };

  for (; index < lines.length; index += 1) {
    const raw = lines[index] ?? "";
    const lineNumber = index + 1;
    const fence = inComment ? null : FENCE_PATTERN.exec(raw);

    if (fence) {
      const marker = fence[2] ?? "";
      const closing = new RegExp(
        `^[\\s>]*${marker[0] ?? "`"}{${marker.length},}\\s*$`
      );
      const body: MarkdownDocument["fences"][number]["lines"] = [];
      let end = index + 1;

      while (end < lines.length && !closing.test(lines[end] ?? "")) {
        body.push({ text: lines[end] ?? "", line: end + 1 });
        end += 1;
      }

      if (ignoring === null) {
        document.fences.push({
          language: (fence[3] ?? "").toLowerCase(),
          line: lineNumber,
          lines: body
        });
      }

      if (ignoring === "pending") {
        ignoring = null;
      }

      index = end;
      continue;
    }

    const generatedList = GENERATED_LIST_PATTERN.exec(raw)?.[1];

    if (generatedList === "START") {
      const end = lines.findIndex(
        (line, position) =>
          position > index && GENERATED_LIST_PATTERN.exec(line)?.[1] === "END"
      );
      index = end === -1 ? index : end;
      continue;
    }

    if (!inComment && IGNORE_PATTERN.test(raw)) {
      ignoring = "pending";
      continue;
    }

    if (raw.trim().length === 0) {
      ignoring = ignoring === "active" ? null : ignoring;
      continue;
    }

    if (ignoring !== null) {
      ignoring = "active";
      document.ignoredLines.add(lineNumber);
    }

    let text = raw;

    if (inComment) {
      const end = text.indexOf("-->");
      if (end === -1) {
        continue;
      }
      text = text.slice(end + 3);
      inComment = false;
    }

    const source = text;

    text = text.replace(
      CODE_SPAN_PATTERN,
      (span: string, _marker: string, code: string) => {
        document.codeSpans.push({ text: code.trim(), line: lineNumber });
        return " ".repeat(span.length);
      }
    );
    text = text.replace(/<!--.*?-->/g, "");
    const commentStart = text.indexOf("<!--");

    if (commentStart !== -1) {
      text = text.slice(0, commentStart);
      inComment = true;
    }

    const heading = /^\s{0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/.exec(source);
    const htmlHeading = /<h([1-6])[^>]*>(.*?)<\/h\1>/i.exec(source);
    const underline = /^\s{0,3}(=+|-+)\s*$/.exec(lines[index + 1] ?? "");

    if (heading) {
      addHeading(heading[2] ?? "", (heading[1] ?? "").length, lineNumber);
    } else if (htmlHeading) {
      addHeading(htmlHeading[2] ?? "", Number(htmlHeading[1]), lineNumber);
    } else if (underline && !/^\s*(?:[-*+>|]|\d+[.)]\s)/.test(source)) {
      addHeading(
        source.trim(),
        underline[1]?.startsWith("=") ? 1 : 2,
        lineNumber
      );
    }

    for (const match of text.matchAll(HTML_ANCHOR_PATTERN)) {
      document.anchors.add((match[1] ?? "").toLowerCase());
    }

    const definition = LINK_DEFINITION_PATTERN.exec(text);
    const targets = [
      ...(definition ? [definition[1]] : []),
      ...[...text.matchAll(INLINE_LINK_PATTERN)].map((match) => match[1]),
      ...[...text.matchAll(HTML_LINK_PATTERN)].map((match) => match[1])
    ];

    for (const target of targets) {
      if (target) {
        document.links.push({ text: target, line: lineNumber });
      }
    }
  }

  return document;
}

export function slugify(heading: string): string {
  return headingText(heading)
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
    .replace(/ /g, "-");
}

function headingText(raw: string): string {
  return raw
    .trim()
    .replace(CODE_SPAN_PATTERN, (_span, _marker: string, code: string) =>
      code.replace(/[<>_]/g, (character) => (character === "_" ? "\u203f" : ""))
    )
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/!\[[^\]]*\]\[[^\]]*\]/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/(^|[^\w`])__?(?=\S)([^`]*?\S)__?(?![\w`])/g, "$1$2")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&\w+;/g, "")
    .replace(/\u203f/g, "_");
}
