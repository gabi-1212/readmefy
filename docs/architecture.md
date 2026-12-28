# Architecture

readmefy does three things in order.

1. **Read the repository.** `src/core/analyze-repo.ts` collects facts from files such as `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, the Makefile, `.env.example` and the license.
2. **Read the Markdown.** `src/core/parse-markdown.ts` finds the links, headings, code and comments, with their line numbers.
3. **Compare them, or write.** `check` gives both to every rule in `src/rules`. `generate` renders the blocks in `src/generators`.

## Promises

These are worth protecting in a review:

- **It never changes text outside a block.** `src/generators/update-readme.ts` replaces only the lines between two markers. Line endings and spacing outside them stay the same.
- **It never runs your project.** Repository files are only read. The one exception is a readmefy config file written in JavaScript or TypeScript.
- **It never uses the network.** This keeps it fast, private and predictable.
- **The same repository gives the same result.** Files are sorted, and there are no dates or random values in the output.
- **It is quiet when unsure.** A rule that cannot read something reports nothing.

## Tests

- `tests/rules` has the tests for each check.
- `tests/generate-readme.test.ts` proves that text outside blocks stays the same.
- `npm run verify:examples` checks the README of every example.
- `npm run verify:docs` runs readmefy on its own docs.
