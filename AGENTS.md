# AGENTS.md – alfred-protocol

This repo is the **contract** of Alfred: the HTTP API (`openapi.yaml`) and the device protocol
(`PROTOCOL.md`, later `schemas/`). It contains no server or UI code.

Project overview, personas, user stories and all decisions:
<https://github.com/platteXDlol/alfred-server/tree/main/docs> (`SPEC.md`, `STORIES.md`).

## Repos
| Repo | Role |
|---|---|
| `alfred-protocol` (this) | Contract: OpenAPI 3.1, device protocol, JSON schemas, versioned by git tags |
| `alfred-server` | Backend in Go; implements the contract; contract tests against `openapi.yaml` |
| `alfred-web` | Dashboard in Svelte 5; built against a mock server generated from `openapi.yaml` |

## Working rules (all Alfred repos – mandatory)

1. **Test-driven development.** Write or change a test first, run it, see it fail, then write the code. A bug fix starts with a test that reproduces the bug.
2. **Ask before any decision.** Design, naming, dependencies, behaviour, tools: offer 2–3 options with a recommendation and wait for the owner's answer. Do not invent requirements. Record decisions in the PR description (and in `alfred-server/docs/SPEC.md` → Decision Log when they are project-wide).
3. **One branch per thing.** Branch names: `feat/…`, `fix/…`, `docs/…`, `refactor/…`, `test/…`, `chore/…`, `ci/…`. Never put two unrelated things in one branch. Branch from an up-to-date `main`.
4. **Every change goes through a pull request. Never merge yourself** – the owner reviews and merges. Never commit or push to `main`. Never force-push. Never rewrite pushed history.
5. **Commits:** `type(scope): short summary` in English; small, one logical step each. Before committing run `git status` and `git diff --staged`; no secrets, no unrelated files.
6. **Verify before saying done:** run the full test suite, linter and type/contract checks yourself and read the output. The PR description says what changed, which tests prove it, and what was not checked.
7. **Secrets** never go into tracked files. Use `.env` (gitignored) and `.env.example` with placeholders.
8. Code, identifiers, comments, commit messages and PR text are in English.

## Rules specific to this repo

- **The contract leads.** Server and web follow this repo, never the other way round. A change here is its own PR; server and web adapt in their own PRs afterwards.
- **"Test first" here means:** add or change an example/schema check that fails, then change the contract.
- Every change updates `CHANGELOG.md` (section *Unreleased*). Breaking changes are marked **BREAKING**.
- Versioning: semver git tags (`v0.1.0`). While `0.x` a minor bump may break, a patch never does. The owner creates release tags.
- Secrets are always write-only in the API (`writeOnly: true`, responses only expose `has…` booleans).
- Every operation has an `operationId` (used for code generation in Go and TypeScript).
- Every JSON response has one inline `example` that matches its schema (mock servers return it; `npm run lint` enforces it).

## Checks

CI (`.github/workflows/contract-lint.yml`) runs the same commands on every pull request. Run them locally before pushing (Node 24):

```sh
npm ci
npm run lint   # Spectral lints openapi.yaml with .spectral.yaml
npm test       # proves the ruleset rejects test/fixtures/invalid-openapi.yaml,
               # then validates examples/<event>/{valid,invalid}/ against schemas/<event>.schema.json
```

A new device event needs `schemas/<event>.schema.json` plus at least one valid and one invalid
example, otherwise `npm test` fails. Spectral: only errors fail. Expected: `0 errors`; the one remaining warning (`info-contact`) is accepted.

## Tickets

See [docs/TICKETS.md](docs/TICKETS.md).
