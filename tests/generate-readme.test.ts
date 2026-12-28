import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runGenerateCommand } from "../src/commands/generate.js";
import { createRepo } from "./helpers.js";

async function generate(files: Record<string, string | object>) {
  const cwd = await createRepo(files);
  const result = await runGenerateCommand({ cwd });
  return {
    ...result,
    written: await readFile(result.outputPath, "utf8"),
    file: path.basename(result.outputPath)
  };
}

describe("creating a README", () => {
  it("uses the commands of the project's own language", async () => {
    const install = async (files: Record<string, string | object>) =>
      /## Install\s+```bash\n(.*)\n/.exec((await generate(files)).written)?.[1];

    expect(await install({ "package.json": { name: "a", main: "a.js" } })).toBe(
      "npm install a"
    );
    expect(
      await install({ "package.json": { name: "@b/a", bin: "a.js" } })
    ).toBe("npm install --global @b/a");
    expect(await install({ "pyproject.toml": '[project]\nname = "a"' })).toBe(
      "pip install a"
    );
    expect(await install({ "Cargo.toml": '[package]\nname = "a"' })).toBe(
      "cargo add a"
    );
    expect(
      await install({
        "Cargo.toml": '[package]\nname = "a"',
        "src/main.rs": ""
      })
    ).toBe("cargo install a");
    expect(
      await install({ "go.mod": "module github.com/b/a/v2", "main.go": "" })
    ).toBe("go install github.com/b/a/v2@latest");
  });

  it("escapes pipes and leaves lifecycle hooks out of the scripts table", async () => {
    const { written } = await generate({
      "package.json": {
        name: "a",
        scripts: { build: "a | b", prebuild: "c", prepare: "d" }
      }
    });

    expect(written).toContain("| `npm run build` | `a \\| b`     |");
    expect(written).not.toContain("prebuild");
    expect(written).not.toContain("prepare");
  });
});

describe("updating a README", () => {
  const manifest = { name: "a", scripts: { build: "tsup" } };

  it("does not touch a README without blocks", async () => {
    const readme = "# Mine\n\nWritten   by hand.\n";
    const result = await generate({
      "package.json": manifest,
      "readme.md": readme
    });

    expect(result.status).toBe("unmanaged");
    expect(result.file).toBe("readme.md");
    expect(result.written).toBe(readme);
  });

  it("changes only what is inside a block", async () => {
    const before = "# Mine\r\n\r\n*  odd   spacing\r\n\r\n";
    const after = "\r\n\r\nLast line without a newline";
    const start = "<!-- readmefy:start:scripts -->";
    const end = "<!-- readmefy:end:scripts -->";
    const result = await generate({
      "package.json": manifest,
      "README.md": `${before}${start}\r\n### My commands\r\nold\r\n${end}${after}`
    });

    expect(result.status).toBe("updated");
    expect(result.written.startsWith(`${before}${start}`)).toBe(true);
    expect(result.written.endsWith(`${end}${after}`)).toBe(true);
    expect(result.written).toContain("### My commands\r\n\r\n| Command");
    expect(result.written).not.toContain("old");
  });

  it("does nothing the second time", async () => {
    const cwd = await createRepo({ "package.json": manifest });

    expect((await runGenerateCommand({ cwd })).status).toBe("created");
    expect((await runGenerateCommand({ cwd })).status).toBe("unchanged");
  });

  it("leaves protected blocks and examples in code alone", async () => {
    const readme = [
      "```md",
      "<!-- readmefy:start:scripts -->",
      "<!-- readmefy:end:scripts -->",
      "```",
      "",
      "<!-- readmefy:start:overview -->",
      "Mine.",
      "<!-- readmefy:end:overview -->",
      ""
    ].join("\n");

    expect(
      (await generate({ "package.json": manifest, "README.md": readme }))
        .written
    ).toBe(readme);
  });
});
