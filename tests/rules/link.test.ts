import { describe, expect, it } from "vitest";
import { check } from "../helpers.js";

describe("link", () => {
  it("reports missing files in links, images, and HTML", async () => {
    const findings = await check({
      "docs/setup.md": "",
      "README.md":
        '[a](docs/start.md)\n![b](./logo.png)\n<img src="hero.svg">\n[c]: guide.md\n'
    });

    expect(findings.map(({ line, message }) => [line, message])).toEqual([
      [1, "docs/start.md does not exist."],
      [2, "logo.png does not exist."],
      [3, "hero.svg does not exist."],
      [4, "guide.md does not exist."]
    ]);
  });

  it("reports a wrong case, which works on macOS but not on GitHub", async () => {
    const [finding] = await check({
      "CONTRIBUTING.md": "",
      "README.md": "[Contribute](contributing.md)\n"
    });

    expect(finding?.hint).toBe("Did you mean CONTRIBUTING.md?");
  });

  it("checks GitHub URLs that point into the same repository", async () => {
    const findings = await check({
      "package.json": { name: "demo", repository: "acme/demo" },
      "README.md":
        "[a](https://github.com/acme/demo/blob/main/docs/a.md)\n[b](https://github.com/acme/other/blob/main/docs/a.md)\n"
    });

    expect(findings.map(({ line }) => line)).toEqual([1]);
  });

  it("accepts files, folders, web links, and links above the repository", async () => {
    expect(
      await check({
        "docs/a b.md": "",
        "README.md":
          "[a](docs/a%20b.md?raw=true) [b](/docs/) [c](https://example.com) [d](mailto:a@b.co) [e](../../issues)\n"
      })
    ).toEqual([]);
  });

  it("ignores links in code and comments", async () => {
    expect(
      await check({
        "README.md":
          "`[a](a.md)`\n\n<!-- [b](b.md) -->\n\n<!--\n[c](c.md)\n-->\n\n```md\n[d](d.md)\n```\n"
      })
    ).toEqual([]);
  });

  it("resolves links from the folder of the checked file", async () => {
    expect(
      await check(
        {
          "docs/a.md": "[b](b.md) [root](../README.md)\n",
          "docs/b.md": "",
          "README.md": ""
        },
        ["docs/*.md"]
      )
    ).toEqual([]);
  });
});
