# alfred-protocol – tickets M1a

One ticket = one branch = one PR. Ask the owner before every open decision (marked **Q**).

**P1 Contract CI** – `ci/contract-lint`
GitHub Actions on every PR: lint `openapi.yaml`.
Decided: Spectral (`spectral:oas`, `operation-description` off), pinned via `package.json`; only errors fail.
JSON-schema validation moved to P2, where the first schemas exist.
- Given an invalid `openapi.yaml`, when a PR is opened, then CI fails.
Deps: none.

**P2 Device event schemas** – `feat/device-event-schemas`
JSON schemas in `schemas/` for every `alfred-*` event and `error`, with example messages.
Adds a CI step that validates the schemas and the examples against them (moved here from P1).
Decided: ajv (draft 2020-12) in a `node:test` script; capabilities `audio-in`, `audio-out`, `display`,
`wake-word`; emotions neutral, happy, worried, teasing, thinking, sad, surprised; barge-in confirmed,
the server ends TTS with `audio-stop` and sends `alfred-state listening`; unknown fields allowed;
`error.code` is a free string.
- Given an example message that breaks its schema, then CI fails.
Deps: P1.

**P3 Browser transport** – `feat/browser-transport`
Wyoming over WebSocket for push-to-talk in the dashboard: path, port, message framing, auth.
Decided: owner session cookie + `Origin` check (`alfred-hello` without token); `/api/v1/voice` on the
HTTP port, also in openapi.yaml (101/401/403); Wyoming TCP default port 10700; one binary message =
one event with the TCP bytes, text message → close 1003; temporary `deviceId` per connection;
logout/password change closes the socket.
Deps: P2.

**P4 Response examples** – `docs/api-examples`
An example for every response in `openapi.yaml`, so mock servers return realistic data.
Decided: one inline `example` per JSON response (zip export excluded); enforced by the Spectral rule
`response-example-required` and `oas3-valid-media-example`, both errors.
Deps: P1.

**P5 Release v0.1.0** – owner tags `v0.1.0` after P1–P4 are merged; CHANGELOG section renamed.
Decided: "draft" label dropped (`info.version: 0.1.0`, status lines in PROTOCOL.md and README.md).
Deps: P1–P4.
