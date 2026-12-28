# Changelog

All notable changes to this project will be documented in this file.

## 0.2.0 - 2026-12-28

readmefy now finds mistakes in the README you already have.

### Breaking changes

- `readmefy` no longer replaces a README. It only updates the text between `readmefy:start` and `readmefy:end` markers, and leaves a README without markers alone. Use `--force` to replace the whole file.
- `readmefy check` reports what is wrong and on which line. Before, it failed whenever the README was not exactly what readmefy would write.
- The JSON output of `check` and `generate` has changed.
- A new README is shorter, and leaves out sections that readmefy has nothing to say about.
- `mergeReadme` is now `updateReadme` in the JavaScript API.

### Added

- Ten checks: `script`, `link`, `anchor`, `import`, `install`, `env`, `runtime`, `license`, `workflow` and `stale`.
- `readmefy check` takes file names, so it can check any Markdown file.
- `<!-- readmefy-ignore -->` and the `rules` setting turn checks off.
- Findings show up on the lines of a pull request in GitHub Actions.
- A `packages` block for monorepos.
- Install and development commands for Python, Rust and Go projects.
- Make targets, and more licenses.
- A `files` input for the GitHub Action.

### Fixed

- The GitHub Action no longer puts its inputs straight into a shell command.
- The GitHub Action no longer applies `cwd` twice.
- CI badge links work for workflows in `.github/workflows`.
- A pipe character in a script no longer breaks the scripts table.
- A `package.json` in a subfolder no longer makes a project a monorepo.
- GPL-2.0 and BSD licenses are recognised.

## 0.1.0 - 2026-03-12

- Initial public release of the `readmefy` CLI.
- Repository analysis for Node, Next.js, Vite, Python, Rust, Go, monorepos, and Dockerized services.
- Deterministic README generation with protected marker merge behavior.
- `generate`, `check`, `init`, and `doctor` commands.
- Official GitHub Action and example-driven snapshot coverage.
