# Alfred device protocol

Status: **0.1.0** (milestone M1a). Changes are decided in a ticket
(see [docs/TICKETS.md](docs/TICKETS.md)) and need the owner's approval.

The HTTP API for the dashboard is in [openapi.yaml](openapi.yaml). This file covers how
**devices** (browser, desktop, phone, hologram, satellite) talk to `alfred-server`.

## 1. Transports

| Transport | Used by | Why |
|---|---|---|
| **Wyoming over TCP**, default port `10700` | desktop, phone, hologram, satellites (ESP32, Linux) | Standard voice protocol and the usual Wyoming port; existing satellites work unchanged |
| **Wyoming over WebSocket**, `/api/v1/voice` on the HTTP port | browser push-to-talk in `alfred-web` | Browsers cannot open raw TCP; see 1.1 |

Both ports are configurable on the server.

### 1.1 Browser transport (Wyoming over WebSocket)

- **URL:** `ws://<host>/api/v1/voice` (`wss://` behind a TLS reverse proxy). Same host and port as the
  dashboard, so the session cookie is sent and no CORS is needed. Listed in openapi.yaml as
  `openVoiceSocket`.
- **Auth:** the owner's `alfred_session` cookie on the upgrade request. No or invalid session → `401`.
  The server only accepts an `Origin` equal to its own host, otherwise `403` (blocks cross-site
  WebSocket hijacking). When the session ends (logout, password change), the server closes the socket.
- **Hello:** the browser sends `alfred-hello` without `token` and with `device.type: "browser"`; a
  `token` sent here is ignored. On TCP `token` stays required. The server answers `alfred-welcome`
  with a temporary `deviceId` for this connection; browsers are not listed in `GET /devices` and
  have no room.
- **Framing:** one WebSocket **binary** message = exactly one Wyoming event, with the same bytes as on
  TCP (header JSON line + optional data + optional payload, section 2). The server closes the socket
  with code `1003` (unsupported data) on a text message.
- **Audio:** same as TCP. The browser converts microphone audio to 16 kHz, 16-bit, mono PCM itself.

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
2. Device sends `alfred-hello` (see 4.1) with its token (browser: session cookie instead, see 1.1)
   and the protocol version it speaks.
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
Known codes:

| Code | When | Connection |
|---|---|---|
| `unauthorized` | missing, unknown or revoked token; an event before `alfred-hello` | closed |
| `unsupported_protocol` | the server does not speak the device's protocol version | closed |
| `invalid_event` | broken Wyoming frame or invalid `alfred-hello` data | closed |
| `too_many_connections` | the server's connection limit is reached | closed |
| `invalid_audio` | microphone `audio-start` is not 16-bit mono PCM at 8–48 kHz | open |
| `recording_too_long` | one recording is longer than the server allows (60 s); followed by `alfred-state idle` | open |
| `not_configured` | a model for the turn is not chosen in Settings; followed by `alfred-state idle` | open |
| `provider_failed` | speech to text, the language model or text to speech failed; followed by `alfred-state idle` | open |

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
- The device protocol has its own version (the `protocol` field in `alfred-hello` / `alfred-welcome`, the
  status line above). It only changes when this document or `schemas/` change for devices; a release that
  only changes `openapi.yaml` keeps it (`v0.2.0` still speaks device protocol `0.1.0`).
- While `0.x`: a minor bump may break; a patch never breaks.
- From `1.0.0`: breaking changes only with a major bump.
- Every change is listed in [CHANGELOG.md](CHANGELOG.md).
