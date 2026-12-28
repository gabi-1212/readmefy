import type { Rule } from "./types.js";

const LICENSES: Array<[string, RegExp]> = [
  ["MIT", /\bMIT\b/],
  ["Apache-2.0", /\bApache\b/i],
  ["GPL", /(?<![AL])\bGPL|GNU General Public/i],
  ["LGPL", /\bLGPL|GNU Lesser General Public/i],
  ["AGPL", /\bAGPL|GNU Affero/i],
  ["BSD", /\bBSD\b/],
  ["ISC", /\bISC\b/],
  ["MPL-2.0", /\bMPL\b|Mozilla Public/i]
];

export const licenseRule: Rule = {
  id: "license",
  description: "A license section that names a different license",
  check({ analysis, document, isReadme }) {
    const actual = LICENSES.filter(([, pattern]) =>
      pattern.test(analysis.license.spdx)
    ).map(([name]) => name);
    const start = document.headings.findIndex(({ text }) =>
      /^licen[cs]e$/i.test(text)
    );
    const heading = document.headings[start];

    if (!isReadme || actual.length === 0 || !heading) {
      return [];
    }

    const end = document.headings[start + 1]?.line ?? document.lines.length + 1;
    const stated = document.lines
      .slice(heading.line, end - 1)
      .flatMap((text, index) =>
        LICENSES.filter(([, pattern]) => pattern.test(text)).map(([name]) => ({
          name,
          line: heading.line + index + 1
        }))
      );
    const first = stated[0];

    if (!first || stated.some(({ name }) => actual.includes(name))) {
      return [];
    }

    return [
      {
        line: first.line,
        message: `This says ${first.name}, but the project is licensed under ${analysis.license.spdx}.`
      }
    ];
  }
};
