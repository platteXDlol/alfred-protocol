# alfred-protocol

The contract between the parts of **Alfred**, a local-first home assistant.

- [`openapi.yaml`](openapi.yaml) – HTTP API between `alfred-server` and `alfred-web` (OpenAPI 3.1).
- [`PROTOCOL.md`](PROTOCOL.md) – how devices (browser, desktop, phone, hologram, ESP32) talk to the server: Wyoming + `alfred-*` events.
- [`schemas/`](schemas/) – JSON schemas for the `alfred-*` and `error` events, with valid/invalid examples in [`examples/`](examples/).
- [`CHANGELOG.md`](CHANGELOG.md) – what changed in which version.

Status: **0.9.0** (M1a complete, M1b in progress) (device protocol `0.1.0`, see [PROTOCOL.md](PROTOCOL.md) 6).

## Why a separate repo?

Backend, dashboard and every device add-on are built and tested independently. They only need
to agree on this contract. The server checks its responses against `openapi.yaml`; the
dashboard runs against a mock server generated from the same file.

## Related repos

- [alfred-server](https://github.com/platteXDlol/alfred-server) – backend (Go); project spec in `docs/`
- [alfred-web](https://github.com/platteXDlol/alfred-web) – dashboard (Svelte 5)

## Licence

[MPL-2.0](LICENSE)
