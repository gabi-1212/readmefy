<div align="center">

# readmefy

**Your code changed. Your README did not. readmefy finds the difference.**

[![npm](https://img.shields.io/npm/v/@gabikamel99/readmefy)](https://www.npmjs.com/package/@gabikamel99/readmefy)
[![CI](https://github.com/gabi-1212/readmefy/actions/workflows/ci.yml/badge.svg)](https://github.com/gabi-1212/readmefy/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![Contributions welcome](https://img.shields.io/badge/contributions-welcome-brightgreen)](./CONTRIBUTING.md)

[What it catches](#what-it-catches) · [Live blocks](#keep-parts-of-your-readme-up-to-date) · [GitHub Action](#run-it-on-every-pull-request) · [Contributing](#contributing)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/check-dark.svg">
  <img src="./docs/assets/check-light.svg" alt="readmefy check lists six mistakes in a README, each with its line number" width="820">
</picture>

</div>

A README goes wrong one small step at a time. Somebody renames a script, moves a file or drops an old Node.js version, and the instructions stop working for the next person who tries them.

readmefy reads your README, compares it with the repository and tells you the exact lines that are no longer true. It needs no configuration, makes no network requests and uses no AI, so the same repository always gives the same answer.

## Try it

Run this in any repository. It only reads files.

```bash
npx @gabikamel99/readmefy check
```

It checks other Markdown files too, such as contributor guides and instructions for coding agents:

```bash
npx @gabikamel99/readmefy check README.md AGENTS.md "docs/**/*.md"
```

You need Node.js 20 or newer to run it. The project you check can be written in anything.

## What it catches

<!-- readmefy-ignore -->

| Check                                   | Your README says                            | Your repository says                            |
| --------------------------------------- | ------------------------------------------- | ----------------------------------------------- |
| [`script`](./docs/checks.md#script)     | `npm run test:units` or `make biuld`        | There is no such script or make target          |
| [`link`](./docs/checks.md#link)         | `[Guide](docs/guide.md)`                    | The file was moved, deleted or never existed    |
| [`anchor`](./docs/checks.md#anchor)     | `[Install](#instalation)`                   | No heading has that name                        |
| [`import`](./docs/checks.md#import)     | `import { makeClient } from "@acme/parcel"` | The package does not export `makeClient`        |
| [`install`](./docs/checks.md#install)   | `npm install parcel`                        | The package is called `@acme/parcel`            |
| [`env`](./docs/checks.md#env)           | A list of environment variables             | `.env.example` has one that the list leaves out |
| [`runtime`](./docs/checks.md#runtime)   | Node.js 18 or newer                         | `package.json` requires 20                      |
| [`license`](./docs/checks.md#license)   | MIT                                         | The project is licensed under Apache-2.0        |
| [`workflow`](./docs/checks.md#workflow) | A CI badge for `test.yml`                   | The workflow is called `tests.yml`              |
| [`stale`](./docs/checks.md#stale)       | A block that readmefy wrote                 | The block is out of date                        |

When readmefy cannot be sure, it stays quiet. A checker that cries wolf gets switched off, so every check is tried on popular repositories before it is added. In December 2026 we ran version 0.2.0 on 330 of them. It found something to fix in 26 READMEs and had nothing to say about the other 304, and we compared each finding with the repository to make sure it was real.

Is a finding wrong for your project? Put `<!-- readmefy-ignore -->` above the paragraph, table or code block, or [turn the check off](./docs/configuration.md#rules). Then please [report the false alarm](https://github.com/gabi-1212/readmefy/issues/new?template=false_alarm.yml), because we treat those as bugs.

## Keep parts of your README up to date

Some parts of a README are facts that already live in your repository. Put an empty block where you want one:

```md
## Scripts

<!-- readmefy:start:scripts -->
<!-- readmefy:end:scripts -->
```

Run `npx @gabikamel99/readmefy` and it fills the block in:

```md
## Scripts

<!-- readmefy:start:scripts -->

| Command         | What it runs |
| --------------- | ------------ |
| `npm run build` | `tsup`       |
| `npm test`      | `vitest run` |

<!-- readmefy:end:scripts -->
```

Run it again whenever something changes. **Text outside the blocks is never touched**, and `check` tells you when a block is out of date.

There are blocks for `badges`, `tech-stack`, `scripts`, `environment`, `packages`, `structure` and `ci-cd`.

### No README yet?

The same command writes a short first one from what it finds in your repository. It knows the install commands for npm, pnpm, Yarn, Bun, Python, Rust and Go projects. The [examples](./examples) folder shows what you get.

## Run it on every pull request

```yaml
name: README

on: pull_request

jobs:
  readme:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: gabi-1212/readmefy@main
        with:
          files: README.md docs/*.md
```

Each mistake shows up on the line that causes it. The [CI guide](./docs/ci.md) has every option, and a version without the action.

## Contributing

readmefy gets better each time somebody notices a new way for a README to be wrong. **Every check is one small file**, so adding yours is a good first contribution, even if you are new to the project.

```bash
git clone https://github.com/gabi-1212/readmefy.git
cd readmefy
npm install
npm test
```

- **Report a false alarm.** The line and a link to the repository are enough.
- **Suggest a check.** Tell us about the last README that wasted your time.
- **Write a check.** [CONTRIBUTING.md](./CONTRIBUTING.md#write-a-check) goes through one from start to finish.
- **Pick an idea.** The [roadmap](./ROADMAP.md) lists checks that nobody has started.

## Documentation

- [Checks](./docs/checks.md): what each one reports, and what it ignores
- [Getting started](./docs/getting-started.md): every command
- [Configuration](./docs/configuration.md): turn checks off, or change the generated README
- [Continuous integration](./docs/ci.md): GitHub Actions and other systems
- [Architecture](./docs/architecture.md): how the code is organised

## License

[MIT](./LICENSE)
