# markdown-kit

<!-- readmefy:start:badges -->

[![npm](https://img.shields.io/npm/v/@acme/markdown-kit)](https://www.npmjs.com/package/@acme/markdown-kit)
![License](https://img.shields.io/badge/license-MIT-blue)

<!-- readmefy:end:badges -->

Utilities for rendering deterministic markdown fragments.

## Install

```bash
npm install @acme/markdown-kit
```

## Usage

```ts
import {
  createChecklist,
  createHeading,
  MARKDOWN_KIT_VERSION,
} from "@acme/markdown-kit";
```

## Development

```bash
git clone https://github.com/acme/markdown-kit.git
cd markdown-kit
npm install
npm test
```

## Scripts

<!-- readmefy:start:scripts -->

| Command         | What it runs                               |
| --------------- | ------------------------------------------ |
| `npm run build` | `tsup src/index.ts --format esm,cjs --dts` |
| `npm run lint`  | `eslint src`                               |
| `npm test`      | `vitest run`                               |

<!-- readmefy:end:scripts -->

## License

MIT
