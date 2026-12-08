# Changelog

All notable changes to the Alfred contract. Versions follow [semver](https://semver.org/);
while `0.x`, a minor version may contain breaking changes.

## Unreleased

### Added
- Draft HTTP API for M1a (`openapi.yaml`): health, setup, auth, providers, rooms, devices and pairing, settings, memory, turns.
- Draft device protocol (`PROTOCOL.md`): Wyoming framing, `alfred-hello`/`welcome`/`state`/`text`/`emotion`, voice turn, versioning.
- Contract CI: GitHub Actions lints `openapi.yaml` with Spectral on every pull request (`npm run lint`, `npm test`).
