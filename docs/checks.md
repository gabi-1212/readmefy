# Checks

`readmefy check` runs every check below. Each finding shows the line, what is wrong, the name of the check, and a suggestion when there is an obvious one.

All checks read the Markdown as GitHub shows it, so text inside HTML comments is ignored.

## script

Commands that run a script or make target that does not exist.

It looks at `npm run`, `pnpm run`, `yarn run`, `bun run`, short forms such as `npm test`, and `make`. Scripts of every package in a workspace count.

It ignores commands that run after a `cd` into a folder outside the repository, and scripts that the README tells the reader to add.

## compose

Docker Compose commands that name a service the Compose file does not define, such as `docker compose up database` after the service was renamed to `db`.

It reads `compose.yaml`, `compose.yml`, `docker-compose.yaml` or `docker-compose.yml`, and checks the service names in `up`, `run`, `exec`, `logs`, `restart` and similar commands. For `exec` and `run` only the first name is a service; the rest is the command inside the container.

It ignores commands that use `-f`/`--file` (a different Compose file), placeholders and variables, and repositories without a readable Compose file.

## link

Links and images that point to a file that does not exist.

It covers Markdown links, reference links, HTML `href` and `src`, and GitHub URLs that point into the same repository. Upper and lower case must match, because a link that works on macOS can still be broken on GitHub.

It ignores other websites. readmefy never makes network requests.

## anchor

Links to a heading that does not exist, in the same file or in another Markdown file.

Anchors are built the way GitHub builds them. Custom `<a name="...">` and `id="..."` anchors count.

## import

Code examples that import a name the package does not export.

It reads the exports of a JavaScript or TypeScript package from its source. When it cannot follow all of them, it reports nothing.

## install

Install commands that leave out the scope of the package name, which would install somebody else's package.

## env

Variables in .env.example that the README leaves out.

It only reports this when the README already covers at least half of the variables. A README that sends people to `.env.example` is fine.

## runtime

Node.js or Python versions older than the project supports.

<!-- readmefy-ignore -->

It compares phrases such as "Node.js 18 or newer" and "Python 3.9+" with `engines` in `package.json` or `requires-python` in `pyproject.toml`.

## license

A license section that names a different license than the project uses.

## workflow

CI badges for a workflow file that does not exist.

## stale

readmefy blocks that no longer match the repository, that have a misspelled name, or that are missing their end marker. Run `readmefy` to update them.

## Turn a check off

For one paragraph, list, table or code block, put a comment above it:

```md
<!-- readmefy-ignore -->

Run `npm run something-special` in your own project.
```

For the whole repository, use the [`rules` setting](./configuration.md#rules).
