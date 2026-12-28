import { describe, expect, it } from "vitest";
import { check } from "../helpers.js";

const manifest = { name: "demo", scripts: { "test:unit": "vitest" } };

describe("script", () => {
  it("reports a script that is not in package.json", async () => {
    expect(
      await check({
        "package.json": manifest,
        "README.md": "```bash\nnpm run test:unti\n```\n"
      })
    ).toEqual([
      {
        rule: "script",
        file: "README.md",
        line: 2,
        message: 'There is no "test:unti" script in package.json.',
        hint: 'Did you mean "test:unit"?'
      }
    ]);
  });

  it("reports a missing make target", async () => {
    const findings = await check({
      Makefile: "build:\n\tgo build\n",
      "README.md": "Run `make biuld`.\n"
    });

    expect(findings[0]?.message).toBe(
      'There is no "biuld" target in the Makefile.'
    );
    expect(findings[0]?.hint).toBe('Did you mean "build"?');
  });

  it("accepts scripts from workspace packages", async () => {
    expect(
      await check({
        "package.json": manifest,
        "packages/web/package.json": { name: "web", scripts: { dev: "vite" } },
        "README.md": "Run `npm run dev`.\n"
      })
    ).toEqual([]);
  });

  it("accepts a script that the README tells the reader to add", async () => {
    expect(
      await check({
        "package.json": manifest,
        "README.md":
          '```json\n{ "scripts": { "docs": "demo" } }\n```\n\n```bash\nnpm run docs\n```\n'
      })
    ).toEqual([]);
  });

  it("ignores commands that run in another project", async () => {
    expect(
      await check({
        "package.json": manifest,
        "README.md":
          "```bash\nnpx demo my-app\ncd my-app\n```\n\n```bash\nnpm start\n```\n"
      })
    ).toEqual([]);
  });

  it("ignores prose, other languages, and repositories without scripts", async () => {
    expect(
      await check({
        "package.json": manifest,
        "README.md":
          "Then run npm run nothing.\n\n```diff\n- npm run nothing\n```\n\n`bun run src/dev.ts`\n"
      })
    ).toEqual([]);
    expect(
      await check({ "go.mod": "module x", "README.md": "`npm run dev`\n" })
    ).toEqual([]);
  });
});
