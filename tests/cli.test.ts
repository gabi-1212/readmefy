import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { copyExample, createRepo, projectRoot } from "./helpers.js";

const execFileAsync = promisify(execFile);

function run(...args: string[]) {
  return execFileAsync(
    process.execPath,
    ["--import", "tsx", "src/cli.ts", ...args],
    {
      cwd: projectRoot,
      env: { ...process.env, GITHUB_ACTIONS: "true", GITHUB_WORKSPACE: "/" }
    }
  );
}

describe("CLI", () => {
  it("exits with 0 when the README matches", async () => {
    const cwd = await copyExample("npm-library");
    const { stdout } = await run("check", "--cwd", cwd);

    expect(stdout).toBe("✓ README.md matches the repository.\n");
  });

  it("exits with 1 and annotates the pull request on GitHub", async () => {
    const cwd = await createRepo({ "README.md": "[a](a.md)\n" });

    await expect(run("check", "--cwd", cwd)).rejects.toMatchObject({
      code: 1,
      stdout: expect.stringMatching(
        /1 {2}a\.md does not exist\. link[\s\S]*::error file=.*README\.md,line=1,title=readmefy link::a\.md does not exist\./
      ) as string
    });
  });

  it("explains how to add blocks to an existing README", async () => {
    const cwd = await createRepo({
      "package.json": { name: "a", scripts: { build: "tsup" } },
      "README.md": "# Mine\n"
    });
    const { stdout } = await run("--cwd", cwd);

    expect(stdout).toContain("alone, because it has no readmefy blocks");
    expect(stdout).toContain("<!-- readmefy:start:scripts -->");
  });
});
