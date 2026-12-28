# Governance

readmefy is led by its maintainer, [@gabi-1212](https://github.com/gabi-1212), who reviews pull requests and publishes releases.

## Decisions

- Fixes, new checks, tests and docs can go straight to a pull request.
- Please open an issue first for a change to what `readmefy` writes into a README, or to an existing command or setting.
- A new check needs tests, and should not raise false alarms on popular repositories.

## Releases

- Patch releases fix bugs and false alarms.
- Minor releases can add checks, so a README that passed before can fail after the update.
- Every release is described in the [changelog](./CHANGELOG.md), with breaking changes at the top.
