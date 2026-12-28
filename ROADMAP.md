# Roadmap

The goal is simple. When a README is wrong, readmefy should notice, and when a README is right, it should stay quiet.

## Checks that nobody has started

Each of these is a good first contribution. [CONTRIBUTING.md](./CONTRIBUTING.md#write-a-check) shows how to write one.

- **More task runners.** `script` knows package.json and Makefiles. It could also read a `justfile`, `Taskfile.yml`, `composer.json` or `deno.json`.
- **More install commands.** `install` only covers npm packages. A README can also have the wrong name after `pip install`, `cargo add` or `go get`.
- **Go and Rust versions.** `runtime` covers Node.js and Python. Go projects have a version in `go.mod`, and Rust projects have `rust-version` in `Cargo.toml`.
- **Command-line options.** Report an option in the README that the program does not have.
- **Docker.** Report a `docker compose` command that names a service which is not in the Compose file.
- **Ports.** Report `localhost:3000` when the project listens on another port.

## Bigger ideas

- Fix the simple mistakes automatically, such as a script with one wrong letter.
- Check translated READMEs against the original.
- Read reStructuredText and AsciiDoc files.

Do you want to work on one of these? Open an issue so that two people do not do the same work.
