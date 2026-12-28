import { SECTION_IDS, type SectionId } from "../types/index.js";
import { formatMarkdown } from "../utils/markdown.js";

const START_PATTERN = /^\s*<!--\s*readmefy:start:([a-z0-9-]+)\s*-->\s*$/;
const FENCE_PATTERN = /^\s*(`{3,}|~{3,})/;

export interface ReadmeBlock {
  id: SectionId | null;
  name: string;
  start: number;
  end: number | null;
}

export interface UpdateReadmeInput {
  existing: string;
  protectedSections: SectionId[];
  render: (id: SectionId) => Promise<string>;
}

export interface UpdateReadmeResult {
  content: string;
  blocks: ReadmeBlock[];
  updatedSections: SectionId[];
}

export async function updateReadme(
  input: UpdateReadmeInput
): Promise<UpdateReadmeResult> {
  const eol = input.existing.includes("\r\n") ? "\r\n" : "\n";
  const lines = input.existing.split(/\r?\n/);
  const blocks = findBlocks(lines);
  const updatedSections: SectionId[] = [];

  for (const block of [...blocks].reverse()) {
    if (
      block.id === null ||
      block.end === null ||
      input.protectedSections.includes(block.id)
    ) {
      continue;
    }

    const body = await input.render(block.id);

    if (body === "" || (await isCurrent(lines, block, body))) {
      continue;
    }

    const { heading } = readBlock(lines, block);
    lines.splice(
      block.start + 1,
      block.end - block.start - 1,
      "",
      ...(heading === null ? [] : [heading, ""]),
      ...body.split("\n"),
      ""
    );
    updatedSections.unshift(block.id);
  }

  return {
    content: lines.join(eol),
    blocks,
    updatedSections
  };
}

export function findBlocks(lines: string[]): ReadmeBlock[] {
  const blocks: ReadmeBlock[] = [];
  let fence: string | null = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const marker = FENCE_PATTERN.exec(line)?.[1];

    if (fence !== null) {
      if (marker?.startsWith(fence) && line.trim() === marker) {
        fence = null;
      }
      continue;
    }

    if (marker) {
      fence = marker;
      continue;
    }

    const name = START_PATTERN.exec(line)?.[1];

    if (!name) {
      continue;
    }

    const endPattern = new RegExp(
      `^\\s*<!--\\s*readmefy:end:${name}\\s*-->\\s*$`
    );
    const end = lines.findIndex(
      (candidate, position) => position > index && endPattern.test(candidate)
    );

    blocks.push({
      id: SECTION_IDS.find((id) => id === name) ?? null,
      name,
      start: index,
      end: end === -1 ? null : end
    });

    if (end !== -1) {
      index = end;
    }
  }

  return blocks;
}

export async function isCurrent(
  lines: string[],
  block: ReadmeBlock,
  body: string
): Promise<boolean> {
  const current = readBlock(lines, block).body;
  return current === body || (await formatMarkdown(current)).trim() === body;
}

function readBlock(
  lines: string[],
  block: ReadmeBlock
): { heading: string | null; body: string } {
  const content = lines
    .slice(block.start + 1, block.end ?? undefined)
    .join("\n")
    .trim();
  const heading = /^#{1,6} .*/.exec(content)?.[0] ?? null;

  return {
    heading,
    body: content.slice(heading?.length ?? 0).trim()
  };
}
