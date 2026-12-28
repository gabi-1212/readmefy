# Getting started

Run readmefy without installing it:

```bash
npx @gabikamel99/readmefy check
```

Or add it to a JavaScript project:

```bash
npm install --save-dev @gabikamel99/readmefy
```

## Commands

### `readmefy check [files...]`

Reports what the README gets wrong. It exits with code `1` when it finds something, and never changes a file. Without file names it checks `README.md`. [Checks](./checks.md) describes what it looks for.

### `readmefy`

Updates the readmefy blocks in your README. If there is no README, it creates one. If your README has no blocks, it leaves the file alone and tells you which blocks you can add.

`--force` replaces the whole README, including the text you wrote.

### `readmefy init`

Creates a `readmefy.config.json`. You only need one to change the [defaults](./configuration.md).

### `readmefy doctor`

Shows what readmefy found in your repository. This helps when a block or a finding is not what you expect.

## Options

These work with every command:

- `--cwd <path>`: run in another folder
- `--json`: print JSON, for use in scripts
- `--template <name>`: use the section order of a [template](./templates.md)
- `--no-badges`: leave out badges
- `--debug`: print more details

`readmefy` and `readmefy check` also take `--output <file>` to use another file than `README.md`, and `--no-preserve` to include [protected blocks](./configuration.md#protected-blocks).
