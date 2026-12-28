# Configuration

readmefy works without configuration. To change something, add one of these files to the root of your repository:

- `readmefy.config.json`
- `readmefy.config.ts`
- `readmefy.config.js`, `readmefy.config.mjs` or `readmefy.config.cjs`

## Rules

Turn off a [check](./checks.md) for the whole repository:

```json
{
  "rules": {
    "env": false
  }
}
```

To skip one paragraph, table or code block, put `<!-- readmefy-ignore -->` above it.

## Generated README

These settings change what `readmefy` writes:

- `title`: the title of a new README
- `customIntro`: the text under the title
- `why`: adds a "Why" section
- `features`: a list for the "Features" section
- `template`: `library`, `app`, `cli` or `monorepo`, see [templates](./templates.md)
- `output`: another file than `README.md`
- `sectionOrder`: the sections of a new README, in order
- `sections`: turn sections and blocks on or off
- `badgeConfiguration`: turn `npm`, `license` or `ci` badges on or off
- `structure`: `maxDepth`, `maxEntriesPerDirectory`, `include` and `exclude` for the `structure` block

A TypeScript file gives you completion in your editor:

```ts
import type { ReadmefyConfig } from "@gabikamel99/readmefy";

const config: ReadmefyConfig = {
  template: "library",
  rules: {
    env: false
  },
  structure: {
    maxDepth: 2,
    include: ["src", "tests"]
  }
};

export default config;
```

## Protected blocks

readmefy does not update blocks that are listed in `protectedSections`, so you can write your own text in them. By default these are `overview` and `why`.

```json
{
  "protectedSections": ["overview", "why", "scripts"]
}
```

`--no-preserve` updates them anyway.
