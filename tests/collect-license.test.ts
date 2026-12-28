import { describe, expect, it } from "vitest";
import { collectLicense } from "../src/core/collect-license.js";
import { createRepo } from "./helpers.js";

describe("collectLicense", () => {
  it("recognizes a license from its text", async () => {
    const texts = {
      MIT: "Permission is hereby granted, free of charge, to any person",
      "GPL-3.0":
        "GNU GENERAL PUBLIC LICENSE\n Version 3\n\n GNU Affero General Public License",
      "GPL-2.0": "GNU GENERAL PUBLIC LICENSE\n   Version 2, June 1991",
      "BSD-3-Clause":
        "Redistribution and use in source and binary forms\nNeither the name of",
      UNLICENSED: "All rights reserved."
    };

    for (const [spdx, text] of Object.entries(texts)) {
      const cwd = await createRepo({ "LICENSE.txt": text });
      expect((await collectLicense(cwd, "")).spdx).toBe(spdx);
    }
  });
});
