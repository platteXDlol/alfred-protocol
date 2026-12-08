# Alfred device protocol

Status: **draft 0.1.0** (milestone M1a). Sections marked *TBD* are decided in their ticket
(see [docs/TICKETS.md](docs/TICKETS.md)) and need the owner's approval.

The HTTP API for the dashboard is in [openapi.yaml](openapi.yaml). This file covers how
**devices** (browser, desktop, phone, hologram, satellite) talk to `alfred-server`.

## 1. Transports

| Transport | Used by | Why |
|---|---|---|
| **Wyoming over TCP** | desktop, phone, hologram, satellites (ESP32, Linux) | Standard voice protocol; existing satellites work unchanged |
| **Wyoming over WebSocket** | browser push-to-talk in `alfred-web` | Browsers cannot open raw TCP. One Wyoming event per WebSocket message (header JSON line + optional data + optional payload, as binary message) – *TBD in P3* |

Port numbers and the WebSocket path: *TBD in P3*.

## 2. Wyoming framing (unchanged from upstream)

Reference: <https://github.com/rhasspy/wyoming>. Every event:

```
{"type": "...", "data": {...}, "data_length": N, "payload_length": M}\n
<N bytes of extra JSON data, optional, merged over "data">
<M bytes of binary payload, optional – usually PCM audio>
```

Audio: `audio-start` / `audio-chunk` / `audio-stop` with `rate`, `width`, `channels`;
PCM little-endian signed. Alfred default: 16 kHz, 16-bit, mono for microphone audio. TTS
output format is announced in `audio-start`.

**Rule for all sides: ignore unknown event types.** This keeps new events additive.

## 3. Connection lifecycle

1. Device connects.
2. Device sends `alfred-hello` (see 4.1) with its token and the protocol version it speaks.
3. Server answers `alfred-welcome` or `error` and closes.
4. Voice turns (section 5) until either side disconnects. Devices reconnect with backoff
   (start 0.5 s, double, max 5 s).

Devices get their token once through `POST /api/v1/devices/pair` (see openapi.yaml).
A revoked token is refused at step 3.

## 4. Alfred events

All Alfred-specific events start with `alfred-` so they never collide with upstream Wyoming.

Every event below has a JSON schema in [`schemas/`](schemas/) and examples in
[`examples/`](examples/). A schema checks the event as `{"type": …, "data": …}` after the Wyoming
extra data is merged into `data`. Unknown fields are allowed, so new optional fields are not breaking.

### 4.1 `alfred-hello` (device → server)
```json
{"type": "alfred-hello", "data": {"token": "…", "protocol": "0.1.0", "device": {"type": "desktop", "capabilities": ["audio-in", "audio-out", "display"]}}}
```
Capabilities: `audio-in`, `audio-out`, `display`, `wake-word`.
Device types: same list as `DeviceType` in openapi.yaml.

### 4.2 `alfred-welcome` (server → device)
```json
{"type": "alfred-welcome", "data": {"deviceId": "…", "protocol": "0.1.0", "assistantName": "Alfred"}}
```
If the major (or, while 0.x, the minor) version is not supported, the server sends
`error` with `code: "unsupported_protocol"` and closes.

### 4.3 `alfred-state` (server → device)
What the assistant is doing, for animations: `idle`, `listening`, `thinking`, `speaking`, `acting`.
```json
{"type": "alfred-state", "data": {"state": "thinking"}}
```

### 4.4 `alfred-text` (server → device)
Streamed assistant text deltas, for subtitles and lip sync.
```json
{"type": "alfred-text", "data": {"delta": "Good evening, "}}
```

### 4.5 `alfred-emotion` (server → device)
```json
{"type": "alfred-emotion", "data": {"emotion": "happy"}}
```
Emotions: `neutral`, `happy`, `worried`, `teasing`, `thinking`, `sad`, `surprised`.

### 4.6 `error` (both directions)
```json
{"type": "error", "data": {"code": "unauthorized", "message": "Token revoked"}}
```
`code` is a free string so new codes are not breaking; devices only display `message`.
Known codes: `unauthorized` (missing, unknown or revoked token), `unsupported_protocol`.

## 5. Voice turn (M1a, push-to-talk / client-delimited)

```
device                          server
  | audio-start ----------------> |
  | audio-chunk (100 ms) x n ---> |
  | audio-stop -----------------> |   end of speech
  |              <-- alfred-state thinking
  |              <-- alfred-text  (deltas)
  |              <-- audio-start / audio-chunk ... / audio-stop   (TTS)
  |              <-- alfred-state idle
```

- A new `audio-start` while a turn is running = **barge-in**: the server stops the current
  answer, ends a running TTS stream with `audio-stop` and sends `alfred-state listening`.
  The device stops playback when it receives that state.
- Wake word on the device and server-side VAD come later (not M1a).

## 6. Versioning

- Semantic versioning via git tags on this repo (`v0.1.0`, …).
- While `0.x`: a minor bump may break; a patch never breaks.
- From `1.0.0`: breaking changes only with a major bump.
- Every change is listed in [CHANGELOG.md](CHANGELOG.md).
