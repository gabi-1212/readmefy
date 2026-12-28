import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config/load-config.js";
import { createRepo } from "./helpers.js";

describe("loadConfig", () => {
  it("loads JSON config overrides", async () => {
    const cwd = await createRepo({
      "readmefy.config.json": {
        template: "cli",
        protectedSections: ["overview", "usage"],
        rules: { link: false }
      }
    });
    const { config } = await loadConfig({ cwd });

    expect(config.template).toBe("cli");
    expect(config.protectedSections).toEqual(["overview", "usage"]);
    expect(config.rules.link).toBe(false);
    expect(config.rules.script).toBe(true);
  });
});
