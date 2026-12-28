import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runCheckCommand } from "../src/commands/check.js";
import { formatAnnotations } from "../src/utils/report.js";
import { rules } from "../src/rules/index.js";
import { RULE_IDS } from "../src/types/index.js";
import { check, createRepo, projectRoot } from "./helpers.js";

const manifest = { name: "a", scripts: { build: "tsup" } };

describe("check", () => {
  it("reports blocks that are out of date, misspelled, or not closed", async () => {
    const findings = await check({
      "package.json": manifest,
      "README.md": [
        "<!-- readmefy:start:scripts -->",
        "old",
        "<!-- readmefy:end:scripts -->",
        "<!-- readmefy:start:script -->",
        "<!-- readmefy:end:script -->",
        "<!-- readmefy:start:badges -->"
      ].join("\n")
    });

    expect(findings.map(({ line, message }) => [line, message])).toEqual([
      [1, 'The "scripts" block is out of date.'],
      [4, 'readmefy has no "script" block.'],
      [6, 'The "badges" block is missing its readmefy:end:badges marker.']
    ]);
  });

  it("checks several files", async () => {
    const findings = await check(
      {
        "README.md": "[a](a.md)\n",
        "docs/one.md": "[b](b.md)\n",
        "docs/two.md": "[c](c.md)\n"
      },
      ["README.md", "docs/*.md"]
    );

    expect(findings.map(({ file, message }) => [file, message])).toEqual([
      ["README.md", "a.md does not exist."],
      ["docs/one.md", "docs/b.md does not exist."],
      ["docs/two.md", "docs/c.md does not exist."]
    ]);
  });

  it("refuses files that are missing or outside the repository", async () => {
    const cwd = await createRepo({});

    await expect(runCheckCommand({ cwd })).rejects.toThrow(
      "README.md was not found"
    );
    await expect(
      runCheckCommand({ cwd, files: ["../README.md"] })
    ).rejects.toThrow("is outside");
  });

  it("escapes GitHub annotations", () => {
    expect(
      formatAnnotations(
        [{ rule: "link", file: "a,b.md", line: 2, message: "100%\n::x" }],
        "sub"
      )
    ).toBe(
      "::error file=sub/a%2Cb.md,line=2,title=readmefy link::100%25%0A::x"
    );
  });

  it("runs and documents every rule", async () => {
    const docs = await readFile(
      path.join(projectRoot, "docs/checks.md"),
      "utf8"
    );

    expect(rules.map(({ id }) => id).sort()).toEqual([...RULE_IDS].sort());
    for (const { id, description } of rules) {
      expect(docs).toContain(`## ${id}\n\n`);
      expect(docs).toContain(description);
    }
  });
});
