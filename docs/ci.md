# Continuous integration

`readmefy check` exits with code `1` when it finds a mistake, so it can fail a build.

## GitHub Action

```yaml
name: README

on: pull_request

jobs:
  readme:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: gabi-1212/readmefy@main
```

Findings show up on the lines of the pull request that cause them.

Every input is optional:

- `files`: Markdown files to check, separated by spaces, such as `README.md docs/*.md`
- `mode`: `check` or `generate`, by default `check`
- `cwd`: folder of the repository to run in
- `output`: another file than `README.md`
- `template`: `library`, `app`, `cli` or `monorepo`
- `badges`: `false` leaves out badges
- `preserve`: `false` includes [protected blocks](./configuration.md#protected-blocks)
- `debug`: `true` prints more details
- `node-version`: the Node.js version that runs readmefy

`mode: generate` updates the blocks in the checked out files. It does not commit them.

## Without the action

This works on any system with Node.js 20 or newer:

```bash
npx --yes @gabikamel99/readmefy check README.md
```

On GitHub Actions this also shows the findings on the pull request.
