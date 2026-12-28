import { describe, expect, it } from "vitest";
import { check } from "../helpers.js";

describe("anchor", () => {
  it("reports a missing heading once, with the number of repeats", async () => {
    expect(
      await check({
        "README.md": "[a](#instal) [b](#instal)\n\n## Install\n"
      })
    ).toEqual([
      {
        rule: "anchor",
        file: "README.md",
        line: 1,
        message: "README.md has no heading for #instal. (and 1 more like it)",
        hint: "Did you mean #install?"
      }
    ]);
  });

  it("reports a missing heading in another file", async () => {
    const [finding] = await check({
      "docs/a.md": "# Title\n",
      "README.md": "[a](docs/a.md#usage)\n"
    });

    expect(finding?.message).toBe("docs/a.md has no heading for #usage.");
  });

  it("builds anchors the way GitHub does", async () => {
    const anchors = [
      ["## Fedora/CentOS", "fedoracentos"],
      ["## 🚀 Quick start", "-quick-start"],
      ["## `<Box>` and `a_b`", "box-and-a_b"],
      ["## Declaring _program_ variable", "declaring-program-variable"],
      ["## [Linked](https://example.com) text", "linked-text"],
      ["## <img src='https://example.com/a.png'> ES6", "-es6"],
      ["Underlined\n---", "underlined"],
      ["<h2 align='center'>Centered</h2>", "centered"],
      ["<a name='custom'></a>", "custom"],
      ["## Same\n\n## Same", "same-1"]
    ];

    expect(
      await check({
        "README.md": anchors
          .map(([heading, anchor]) => `${heading}\n\n[x](#${anchor})`)
          .join("\n\n")
      })
    ).toEqual([]);
  });
});
