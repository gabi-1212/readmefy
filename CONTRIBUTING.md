# Contributing

Thank you for helping. Small contributions are welcome here, and you do not have to ask before you open an issue or a pull request.

## Ways to help

- **Report a false alarm.** This is the most useful thing you can do. If readmefy complains about something that is correct, [tell us](https://github.com/gabi-1212/readmefy/issues/new?template=false_alarm.yml).
- **Suggest a check.** If a README sent you the wrong way, [describe it](https://github.com/gabi-1212/readmefy/issues/new?template=feature_request.yml).
- **Write a check.** The [roadmap](./ROADMAP.md) has ideas that nobody has started, and the steps are below.
- **Improve the words.** Clearer messages and docs are real improvements.

## Set up the project

You need Node.js 20 or newer.

```bash
git clone https://github.com/gabi-1212/readmefy.git
cd readmefy
npm install
npm test
```

Try your changes on any repository on your computer:

```bash
npx tsx src/cli.ts check --cwd ../another-project
```

## Write a check

A check is one file in `src/rules`. It gets the repository and the Markdown document, and returns the lines that are wrong. This one reports placeholder text that somebody forgot to replace:

```ts
import type { Rule } from "./types.js";

export const placeholderRule: Rule = {
  id: "placeholder",
  description: "Placeholder text that was never replaced",
  check({ document }) {
    return document.lines.flatMap((text, index) =>
      /lorem ipsum/i.test(text)
        ? [{ line: index + 1, message: "This is still placeholder text." }]
        : []
    );
  }
};
```

1. Add the name to `RULE_IDS` in `src/types/index.ts`. TypeScript then shows you the other place that needs it, `src/config/defaults.ts`.
2. Write the check in `src/rules`, and add it to the list in `src/rules/index.ts`.
3. Test it in `tests/rules`. The `check` helper takes the files of a small repository and returns the findings, so most tests are a few lines long.
4. Describe it in `docs/checks.md`.

What you can use inside a check:

- `document` has the `lines`, `links`, `headings`, `codeSpans` and `fences` of the Markdown file.
- `analysis` has what readmefy knows about the repository, such as scripts, license, exports and environment variables.
- `files` tells you if a path exists, with the same upper and lower case rules as GitHub.

### Avoid false alarms

One wrong finding does more harm than ten missed ones. Before you open a pull request:

- Run your check on a few popular repositories, and look at every finding.
- When the check cannot be sure, return nothing.
- Add a test for a correct README that looks suspicious.

## Before you open a pull request

```bash
npm run check
npm run verify:examples
npm run verify:docs
```

If you changed the README that readmefy generates, run `npm run examples` and commit the result.

<!-- readmefy:start:scripts -->

| Command                   | What it runs                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npm run build`           | `tsup`                                                                                                       |
| `npm run check`           | `npm run lint && npm run typecheck && npm run test`                                                          |
| `npm run dev`             | `tsx watch src/cli.ts`                                                                                       |
| `npm run examples`        | `tsx scripts/update-examples.ts`                                                                             |
| `npm run format`          | `prettier --write .`                                                                                         |
| `npm run lint`            | `eslint .`                                                                                                   |
| `npm test`                | `vitest run`                                                                                                 |
| `npm run test:watch`      | `vitest`                                                                                                     |
| `npm run typecheck`       | `tsc --noEmit`                                                                                               |
| `npm run verify:docs`     | `tsx src/cli.ts check README.md CONTRIBUTING.md ROADMAP.md SUPPORT.md GOVERNANCE.md SECURITY.md "docs/*.md"` |
| `npm run verify:examples` | `tsx scripts/verify-examples.ts`                                                                             |

<!-- readmefy:end:scripts -->

## Find your way around

- `src/rules`: one file for each check
- `src/core`: reads the repository and parses Markdown
- `src/generators`: writes blocks and new READMEs
- `src/commands`: the commands behind the command line
- `examples`: small repositories with the README that readmefy writes for them

[Architecture](./docs/architecture.md) explains how these fit together.

## Be kind

Everyone here follows the [code of conduct](./CODE_OF_CONDUCT.md). Please report security problems as described in [SECURITY.md](./SECURITY.md), and not in a public issue.
