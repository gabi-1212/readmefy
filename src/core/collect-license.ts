import path from "node:path";
import fg from "fast-glob";
import type { LicenseInfo } from "../types/index.js";
import { readTextIfExists } from "../utils/file.js";

const LICENSE_TEXTS: Array<[string, RegExp]> = [
  ["AGPL-3.0", /^\s*gnu affero general public license/i],
  ["LGPL-3.0", /^\s*gnu lesser general public license/i],
  ["GPL-2.0", /^\s*gnu general public license\s+version 2/i],
  ["GPL-3.0", /^\s*gnu general public license/i],
  ["Apache-2.0", /^\s*apache license/i],
  ["MPL-2.0", /^\s*mozilla public license/i],
  ["Unlicense", /this is free and unencumbered software/i],
  ["ISC", /isc license|permission to use, copy, modify, and\/or distribute/i],
  [
    "BSD-3-Clause",
    /redistribution and use in source and binary forms[\s\S]*neither the name/i
  ],
  ["BSD-2-Clause", /redistribution and use in source and binary forms/i],
  ["MIT", /mit license|permission is hereby granted, free of charge/i]
];

export async function collectLicense(
  cwd: string,
  declared: string
): Promise<LicenseInfo> {
  const matches = await fg(["LICEN[CS]E*", "licen[cs]e*", "COPYING*"], {
    cwd,
    onlyFiles: true,
    deep: 1
  });
  const file = matches.sort((left, right) => left.localeCompare(right))[0];

  if (declared.length > 0) {
    return {
      spdx: declared,
      source: "manifest",
      ...(file ? { file } : {})
    };
  }

  if (!file) {
    return {
      spdx: "UNLICENSED",
      source: "unknown"
    };
  }

  const content = (await readTextIfExists(path.join(cwd, file))) ?? "";
  const spdx = LICENSE_TEXTS.find(([, pattern]) => pattern.test(content))?.[0];

  return {
    spdx: spdx ?? "UNLICENSED",
    source: spdx ? "license-file" : "unknown",
    file
  };
}
