import { describe, expect, it } from "vitest";
import { check } from "../helpers.js";

const manifest = { name: "demo", main: "dist/index.js" };

describe("import", () => {
  it("reports a name that is no longer exported", async () => {
    expect(
      await check({
        "package.json": manifest,
        "src/index.ts": 'export * from "./create.js";\n',
        "src/create.ts": "export function createClient() {}\n",
        "README.md": '```ts\nimport {\n  createClint\n} from "demo";\n```\n'
      })
    ).toEqual([
      {
        rule: "import",
        file: "README.md",
        line: 3,
        message: '"demo" does not export createClint.',
        hint: "Did you mean createClient?"
      }
    ]);
  });

  it("accepts renamed, default, and type exports", async () => {
    expect(
      await check({
        "package.json": manifest,
        "src/index.ts":
          "const a = 1;\nexport { a as b, type Options };\nexport default a;\n",
        "README.md":
          '```ts\nimport demo, { b as c, type Options } from "demo";\nconst { b } = require("demo");\n```\n'
      })
    ).toEqual([]);
  });

  it("stays quiet when the exports cannot be read", async () => {
    expect(
      await check({
        "package.json": manifest,
        "src/index.ts": 'export const a = 1;\nexport * from "other";\n',
        "README.md": '```ts\nimport { b } from "demo";\n```\n'
      })
    ).toEqual([]);
  });
});
