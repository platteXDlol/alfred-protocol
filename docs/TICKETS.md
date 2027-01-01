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

**P7 Release v0.2.0** – custom voices (P6) and known error codes; CHANGELOG section renamed, tag `v0.2.0`.
Decided: the device protocol keeps its own version `0.1.0` (unchanged for devices); `info.version: 0.2.0`.
Deps: P1–P4.

**P8 Fast model answers** – `feat/fast-model-answers`
Server T13 (fast path 2): the fast model gets the HA tools plus `hand_to_full_model`. Option for what happens
when it replies with plain text instead of calling a tool.
Decided (2026-12-17): `ModelSettings.fastModelAnswers: boolean`, default `false` (hand to the full model; safe
with weak small models); `true` = speak the reply (quick small talk). Owner chooses per small model.
Deps: P7.

**P9 Release v0.3.0** – `fastModelAnswers` (P8); CHANGELOG section renamed, tag `v0.3.0`.
Device protocol stays `0.1.0` (only `openapi.yaml` changed).
Deps: P8.

**P10 listTurns 400** – `fix/list-turns-bad-request`
Server T17: the contract test found that `GET /turns` had no `400` for an invalid `limit`.
Decided (2026-12-17): add `400 BadRequest` (field error `limit`) instead of clamping the value; patch release.
Deps: P9.

**P11 Release v0.3.1** – `listTurns` 400 (P10); CHANGELOG section renamed, tag `v0.3.1` (patch, not breaking).
Deps: P10.

**P12 Answer language + release v0.4.0** – `feat/language-setting`
Server T16 (default personality): the owner can fix the answer language.
Decided (2026-12-17): `Settings.language` = ISO 639-1 code or `null` (default: the user's language); a set language
also drives Home Assistant's intent language and the filler phrases. Release step in the same PR (minor: new field).
Deps: P11.

**P13 Memory size + release v0.5.0** – `feat/memory-size`
Server T15a (memory): the owner fits the memory files to their model.
Decided (2026-12-21): `Settings.memorySize` = `small` (default; USER.md 1375, MEMORY.md 2200 bytes) / `medium` (×2) /
`large` (×4); lowering deletes nothing – a larger file stays and can only shrink. Release step in the same PR.
Deps: P12.

**P14 Context size + session window + release v0.6.0** – `feat/context-session-settings`
Server T15b (conversations): history within a session needs a budget and a session end.
Decided (2026-12-21): `ModelRef.contextTokens` per LLM (omitted = auto-detect, override wins);
`Settings.sessionIdleMinutes` 1–120, default 15 (per device). Release step in the same PR.
Deps: P13.

## Custom voices (added 2026-12-13)

Decided (owner): a **voice library in Alfred**. The owner uploads a few short recordings; Alfred
stores them and sends the chosen one with every speech request to voice-cloning TTS models
(audio.cpp CosyVoice3 / VoxCPM2: `voice_ref` = base64 WAV, `reference_text` = words spoken in the clip).
Template: slowcore `docs/dashboard.md` ("Reference voice"), `src/providers/native-audio.ts`.

**P6 Custom voices** – `feat/custom-voices`
`/voices` in `openapi.yaml`: list, upload (multipart: name, audio file, optional reference text),
rename / edit reference text, delete, play the stored clip. Settings can pick a custom voice for
text to speech. Secrets: none.
Q: how `ModelSettings.textToSpeech` points to a custom voice (`customVoiceId` field vs. a `voice`
value like `custom:voice_…`); upload limits (5–30 s, max file size, formats, max number of voices);
delete a voice that settings still use (409 like `provider_in_use` vs. fall back to the provider default);
reference text left empty → server fills it via speech to text (slowcore) vs. required.
Decided: `ModelRef.customVoiceId` (either `voice` or `customVoiceId`, enforced with `not`); 5–30 s,
max 10 MB, WAV/MP3/OGG/FLAC/M4A/WebM, no limit on the number of voices; deleting a voice in use
clears `customVoiceId` (fallback to the provider default, no 409); empty reference text → server
transcribes with the configured speech to text, editable via `PATCH /voices/{id}`.
- Given an upload example that breaks the schema, then `npm run lint` fails.
Deps: P5.

## M1b (planned 2026-12-21)

**P15 Personality + weather location + release v0.7.0** – `feat/personality-weather`
Server T21/T22, web W15/W16. `Settings.personality`: `{ preset: butler | friendly | brief | custom,
customText: string (max 2000, required for custom) }`, default `butler`. `Settings.weatherLocation`:
`{ name, country, latitude, longitude } | null` in responses; the patch sends a place name (string) or
null, the server geocodes it (unknown place → 400 at `weatherLocation`). Release step in the same PR.
Deps: P14.

**P17 Saved personalities + release v0.8.0 (BREAKING)** – `feat/saved-personalities`
Owner (2026-12-22): own personalities are saved in a list (name + text), chosen in the personality
dropdown, edited and deleted. `/personalities` CRUD; `Settings.personality` = `{ preset, customId }`
(`customText` removed). Names unique ignoring case (409). Deleting the active one → butler.
Deps: P15.

**P16 Flashcards API + release v0.9.0** – `feat/flashcards`
Server T24, web W17. `GET/POST /decks`, `PATCH/DELETE /decks/{id}`, `GET/POST /decks/{id}/cards`,
`PATCH/DELETE /decks/{id}/cards/{cardId}`, `POST /decks/{id}/import` (CSV as text/csv, response: number
of cards added). Deck: id, name, cardCount, dueCount, createdAt. Card: id, front, back, due (date),
intervalDays, repetitions. 400 with the CSV line number on a bad line; 413 over 1 MB.
Owner (2026-12-22): own small system, not an external MCP (quiz state on the server, works with small
models, no extra app); CSV import only, no `.apkg`. Added while writing it: deck names unique ignoring
case (409), `newCount`, import result `{ added, skipped }`, 500 characters per side, 5000 cards per deck.
Deps: P15.

## Speed (planned 2026-12-23)

**P18 Thinking switch + release v0.10.0** – `feat/full-model-thinking`
Server T31, web W18. `ModelSettings.fullModelThinking` (boolean, default false). Measured with the
owner's full model: first answer text after 0.3–0.4 s without thinking, 1.4–2.4 s with it.
Deps: P16.

**P19 Meaning of the thinking switch + release v0.10.1** – `docs/thinking-while-choosing-tools`
Server T38. Description of `fullModelThinking` only: the first step may always think.
Deps: P18.

## Voices (2027-01-01)

**P25 Voice recordings of any length + release v0.10.2** – `feat/voice-any-length`
Owner: upload any length, use only 14 s. VoxCPM2 in audio.cpp answers 500 from about 15 s on.
