# Changelog

All notable changes to the Alfred contract. Versions follow [semver](https://semver.org/);
while `0.x`, a minor version may contain breaking changes.

## Unreleased

## [0.10.2] - 2027-01-01

### Changed
- `uploadVoice`: recordings of any length from 5 s on, up to 100 MB (was 5–30 s, 10 MB). The server stores the first 14 s; when it cuts, it writes the reference text for the stored part itself and ignores the sent one.

No schema change.

## [0.10.1] - 2026-12-23

### Changed
- `ModelSettings.fullModelThinking`: description only. `false` now allows thinking in the first step (choosing tools or answering directly) and only skips it while wording an answer from tool results. Without thinking in the first step, follow-ups such as "And eggs" were not carried out reliably.

No schema change.

## [0.10.0] - 2026-12-23

### Added
- `ModelSettings.fullModelThinking` (boolean, default `false`): whether a reasoning model may think before it answers. Off by default, because thinking delays the first spoken word.

Not breaking for clients: a new optional field. Servers change behaviour: thinking is off unless it is switched on.

## [0.9.0] - 2026-12-22

### Added
- Flashcards (tag `flashcards`): `/decks` (`listDecks`, `createDeck`, `updateDeck`, `deleteDeck`), `/decks/{id}/cards` (`listCards`, `createCard`), `/decks/{id}/cards/{cardId}` (`updateCard`, `deleteCard`) and `/decks/{id}/import` (`importCards`, CSV as `text/csv`).
- `Deck` `{ id, name, cardCount, dueCount, newCount, createdAt }`; names 1–80, unique ignoring case (`409 name_taken`), so a voice quiz can find the deck by name.
- `Card` `{ id, front, back, due, intervalDays, repetitions }` (SM-2 state; `due: null` = new). Front and back 1–500 characters; at most 5000 cards per deck (`400 deck_full`).
- CSV import: tab, comma or semicolon, quotes; duplicates skipped; all or nothing with the line number in `fields.csv` (`400 invalid_csv`); `413` over 1 MB. Result `{ added, skipped }`.

Not breaking for clients: new paths only.

## [0.8.0] - 2026-12-22

### Added
- `/personalities` (`listPersonalities`, `createPersonality`, `updatePersonality`, `deletePersonality`): the owner's saved personalities with `name` (1–40, unique ignoring case, else `409 name_taken`) and `text` (1–2000). Deleting the active one sets the personality back to butler.

### Changed
- **BREAKING:** `Settings.personality` is now `PersonalitySetting` `{ preset, customId }`: `custom` uses the saved personality `customId` (must exist, else a field error at `personality.customId`). `customText` is removed; servers move a stored text into a saved personality named "Custom".

## [0.7.0] - 2026-12-21

### Added
- `Settings.personality` / `SettingsPatch.personality`: preset `butler` (default), `friendly`, `brief` or `custom` with `customText` (max 2000 characters, kept when another preset is chosen). Replaces only the character description of the system prompt. Choosing `custom` without a text gives a field error at `personality.customText`.
- `Settings.weatherLocation` (`{ name, country, latitude, longitude }` or `null`) and `SettingsPatch.weatherLocation` (a place name the server geocodes with Open-Meteo, or `null` to clear; no match gives a field error at `weatherLocation`). Used for the weather when Home Assistant does not answer it.

Not breaking for clients: new fields (required in `Settings` responses, optional in a patch).

## [0.6.0] - 2026-12-21

### Added
- `ModelRef.contextTokens` (512–2000000, optional; only for `fastModel` / `fullModel`): context size in tokens, the budget for prompt, memory and history. Omitted = detected from the provider (8192 if it cannot).
- `Settings.sessionIdleMinutes` / `SettingsPatch.sessionIdleMinutes` (1–120, default 15): a conversation with a device ends after this many minutes of silence. Required in `Settings` responses; optional in a patch.

### Changed
- `deleteSessions` also deletes the voice turns (`/turns`), since they contain what was said.
- `exportMemory` documents the zip contents: `USER.md`, `MEMORY.md`, `conversations.json`.

Not breaking for clients: new fields.

## [0.5.0] - 2026-12-21

### Added
- `Settings.memorySize` / `SettingsPatch.memorySize`: `small` (default; USER.md 1375, MEMORY.md 2200 bytes), `medium` (twice) or `large` (four times) – the owner fits the memory to their model. Required in `Settings` responses; optional in a patch. Not breaking for clients: a new field.

### Changed
- `putMemoryFile` 413 only when the content is over the limit **and** larger than the stored file, so a file over a lowered limit can still shrink. `MemoryFile` examples use the `small` limits.

### Fixed
- `getMemoryFile` / `putMemoryFile`: 404 for an unknown `{file}`; `putMemoryFile`: 400 for an invalid body (e.g. no `content`). Both were missing.

## [0.4.0] - 2026-12-17

### Added
- `Settings.language` / `SettingsPatch.language`: answer language as an ISO 639-1 code (`de`, `en`, …); `null` (default) = answer in the language the user speaks. A set language also applies to Home Assistant's intents and the filler phrases. Required in `Settings` responses; optional in a patch. Not breaking for clients: a new field.

## [0.3.1] - 2026-12-17

### Fixed
- `GET /turns` (`listTurns`): documents `400` (`invalid_input`, field error `limit`) for a `limit` outside 1–200 or not a whole number. Not breaking: a new error response.

## [0.3.0] - 2026-12-17

### Added
- `ModelSettings.fastModelAnswers` (boolean, default `false`): when the fast model replies with plain text instead of calling a tool, `true` speaks it, `false` hands the text to the full model. Lets each owner choose based on their small model. Not breaking: optional field.

## [0.2.0] - 2026-12-14

### Added
- Known error codes (`PROTOCOL.md` 4.6): `invalid_event`, `too_many_connections`, `invalid_audio`, `recording_too_long`, `not_configured`, `provider_failed`, with whether the connection stays open. Not breaking: `code` stays a free string.
- Custom voices (`voices` tag): `GET/POST /voices` (multipart upload, 5–30 s, max 10 MB; empty reference text is filled by speech to text), `PATCH/DELETE /voices/{id}`, `GET /voices/{id}/audio` (24 kHz mono WAV). Schemas `Voice`, `VoicePatch`.
- `ModelRef.customVoiceId` (text to speech only): use an uploaded voice for voice cloning; either `voice` or `customVoiceId`. Deleting a voice in use clears it, so Alfred falls back to the provider's default voice.

## [0.1.0] - 2026-12-08

### Added
- HTTP API for M1a (`openapi.yaml`): health, setup, auth, providers, rooms, devices and pairing, settings, memory, turns.
- Device protocol (`PROTOCOL.md`): Wyoming framing, `alfred-hello`/`welcome`/`state`/`text`/`emotion`, voice turn, versioning.
- Contract CI: GitHub Actions lints `openapi.yaml` with Spectral on every pull request (`npm run lint`, `npm test`).
- JSON schemas (`schemas/`) and valid/invalid examples (`examples/`) for `alfred-hello`, `alfred-welcome`, `alfred-state`, `alfred-text`, `alfred-emotion` and `error`; `npm test` validates them in CI.
- Device protocol decisions: capability list, 7 emotions (adds `sad`, `surprised`), barge-in ends TTS with `audio-stop` + `alfred-state listening`, known error codes.
- Browser transport (`PROTOCOL.md` 1.1): Wyoming over WebSocket at `/api/v1/voice` on the HTTP port, owner session cookie + `Origin` check, one binary message per event. Wyoming TCP default port `10700`.
- `GET /voice` (`openVoiceSocket`) in `openapi.yaml`: WebSocket upgrade with `101`, `401`, `403`.
- An inline `example` for every JSON response in `openapi.yaml`, so mock servers return realistic data. `npm run lint` fails if one is missing or does not match its schema.

### Changed
- `alfred-hello`: `token` is optional in the schema (omitted on the browser WebSocket; still required on TCP).

[0.6.0]: https://github.com/platteXDlol/alfred-protocol/releases/tag/v0.6.0
[0.5.0]: https://github.com/platteXDlol/alfred-protocol/releases/tag/v0.5.0
[0.4.0]: https://github.com/platteXDlol/alfred-protocol/releases/tag/v0.4.0
[0.3.1]: https://github.com/platteXDlol/alfred-protocol/releases/tag/v0.3.1
[0.3.0]: https://github.com/platteXDlol/alfred-protocol/releases/tag/v0.3.0
[0.2.0]: https://github.com/platteXDlol/alfred-protocol/releases/tag/v0.2.0
[0.1.0]: https://github.com/platteXDlol/alfred-protocol/releases/tag/v0.1.0
