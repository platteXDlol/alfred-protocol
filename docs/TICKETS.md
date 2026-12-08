# alfred-protocol – tickets M1a

One ticket = one branch = one PR. Ask the owner before every open decision (marked **Q**).

**P1 Contract CI** – `ci/contract-lint`
GitHub Actions on every PR: lint `openapi.yaml`, validate JSON schemas and example messages.
Q: tool (recommended: Redocly CLI for OpenAPI; a JSON-schema validator for `schemas/`).
- Given an invalid `openapi.yaml`, when a PR is opened, then CI fails.
Deps: none.

**P2 Device event schemas** – `feat/device-event-schemas`
JSON schemas in `schemas/` for every `alfred-*` event and `error`, with example messages.
Q: capability list, emotion list, barge-in behaviour (PROTOCOL.md sections 4.1, 4.5, 5).
- Given an example message that breaks its schema, then CI fails.
Deps: P1.

**P3 Browser transport** – `feat/browser-transport`
Wyoming over WebSocket for push-to-talk in the dashboard: path, port, message framing, auth
(Q: session cookie of the logged-in owner vs. a browser device token).
Deps: P2.

**P4 Response examples** – `docs/api-examples`
An example for every response in `openapi.yaml`, so mock servers return realistic data.
Deps: P1.

**P5 Release v0.1.0** – owner tags `v0.1.0` after P1–P4 are merged; CHANGELOG section renamed.
Deps: P1–P4.
