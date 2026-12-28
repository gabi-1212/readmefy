import { describe, expect, it } from "vitest";
import { check } from "../helpers.js";

describe("install", () => {
  it("reports an install command without the package scope", async () => {
    const [finding, ...others] = await check({
      "package.json": { name: "@acme/demo" },
      "README.md":
        "```bash\nnpm install demo@latest\nnpm install @acme/demo\n```\n"
    });

    expect(finding?.line).toBe(2);
    expect(finding?.message).toBe(
      'This installs "demo", but the package is called "@acme/demo".'
    );
    expect(others).toEqual([]);
  });
});

describe("env", () => {
  it("reports variables that a documented list leaves out", async () => {
    const [finding] = await check({
      ".env.example": "HOST=\nPORT=\nTOKEN=\n",
      "README.md": "Set `HOST` and `PORT`.\n"
    });

    expect(finding?.message).toBe(
      "The README covers the variables in .env.example, except TOKEN."
    );
  });

  it("stays quiet when the README does not list the variables", async () => {
    expect(
      await check({
        ".env.example": "HOST=\nPORT=\nTOKEN=\n",
        "README.md": "Set `HOST`.\n"
      })
    ).toEqual([]);
  });
});

describe("runtime", () => {
  it("reports a version that is too old", async () => {
    const [finding] = await check({
      "package.json": { name: "demo", engines: { node: "^20.10 || >=22" } },
      "README.md": "You need Node.js 18 or newer.\n"
    });

    expect(finding?.message).toBe(
      "This says Node.js 18, but the project needs 20.10 or newer."
    );
  });

  it("compares Python versions as numbers", async () => {
    const files = {
      "pyproject.toml": '[project]\nname = "demo"\nrequires-python = ">=3.10"\n'
    };

    expect(
      await check({
        ...files,
        "README.md": "For Python 3. Needs Python 3.9+.\n"
      })
    ).toHaveLength(1);
    expect(
      await check({ ...files, "README.md": "Needs Python 3.10+.\n" })
    ).toEqual([]);
  });
});

describe("license", () => {
  it("reports a license section that names another license", async () => {
    const files = { "package.json": { name: "demo", license: "Apache-2.0" } };

    expect(
      await check({ ...files, "README.md": "# Demo\n\n## License\n\nMIT\n" })
    ).toMatchObject([{ rule: "license", line: 5 }]);
    expect(
      await check({
        ...files,
        "README.md": "## License\n\nApache 2.0. Parts are MIT.\n"
      })
    ).toEqual([]);
  });
});

describe("workflow", () => {
  it("reports a badge for a workflow that was renamed", async () => {
    const [finding] = await check({
      "package.json": { name: "demo", repository: "acme/demo" },
      ".github/workflows/tests.yml": "name: Tests\non: push\n",
      "README.md":
        "![CI](https://github.com/acme/demo/actions/workflows/test.yml/badge.svg)\n"
    });

    expect(finding?.message).toBe(".github/workflows/test.yml does not exist.");
    expect(finding?.hint).toBe("Did you mean tests.yml?");
  });
});

describe("turning checks off", () => {
  const readme = "[a](a.md)\n";

  it("skips the block after an ignore comment", async () => {
    const findings = await check({
      "package.json": { name: "demo" },
      "README.md": `<!-- readmefy-ignore -->\n${readme}\n<!-- readmefy-ignore -->\n\n\`\`\`bash\nnpm run a\n\`\`\`\n\n${readme}`
    });

    expect(findings.map(({ line }) => line)).toEqual([10]);
  });

  it("skips rules that the config turns off", async () => {
    expect(
      await check({
        "readmefy.config.json": { rules: { link: false } },
        "README.md": readme
      })
    ).toEqual([]);
  });
});
