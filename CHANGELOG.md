# Changelog

All notable changes to the Alfred contract. Versions follow [semver](https://semver.org/);
while `0.x`, a minor version may contain breaking changes.

## Unreleased

### Added
- Draft HTTP API for M1a (`openapi.yaml`): health, setup, auth, providers, rooms, devices and pairing, settings, memory, turns.
- Draft device protocol (`PROTOCOL.md`): Wyoming framing, `alfred-hello`/`welcome`/`state`/`text`/`emotion`, voice turn, versioning.
- Contract CI: GitHub Actions lints `openapi.yaml` with Spectral on every pull request (`npm run lint`, `npm test`).
- JSON schemas (`schemas/`) and valid/invalid examples (`examples/`) for `alfred-hello`, `alfred-welcome`, `alfred-state`, `alfred-text`, `alfred-emotion` and `error`; `npm test` validates them in CI.
- Device protocol decisions: capability list, 7 emotions (adds `sad`, `surprised`), barge-in ends TTS with `audio-stop` + `alfred-state listening`, known error codes.
