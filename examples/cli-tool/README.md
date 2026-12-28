# env-doctor

<!-- readmefy:start:badges -->

[![npm](https://img.shields.io/npm/v/@acme/env-doctor)](https://www.npmjs.com/package/@acme/env-doctor)
![License](https://img.shields.io/badge/license-MIT-blue)

<!-- readmefy:end:badges -->

CLI tool for checking local environment contracts before deploys.

## Install

```bash
npm install --global @acme/env-doctor
```

## Usage

```bash
env-doctor --help
```

## Environment variables

<!-- readmefy:start:environment -->

| Variable       | Description                       | Example                   |
| -------------- | --------------------------------- | ------------------------- |
| `API_BASE_URL` | API base URL checked by the CLI   | `https://api.example.com` |
| `API_TOKEN`    | Optional token for staging checks |                           |

<!-- readmefy:end:environment -->

## Development

```bash
git clone https://github.com/acme/env-doctor.git
cd env-doctor
npm install
npm test
```

## Scripts

<!-- readmefy:start:scripts -->

| Command         | What it runs                               |
| --------------- | ------------------------------------------ |
| `npm run build` | `tsup src/cli.ts --format esm --dts false` |
| `npm run lint`  | `eslint src`                               |
| `npm test`      | `vitest run`                               |

<!-- readmefy:end:scripts -->

## License

MIT
