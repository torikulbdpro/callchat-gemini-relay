# Call All — Gemini Relay

Tiny zero-dependency Node service that forwards Gemini `generateContent`
calls to Google from a region the Gemini API supports. The main Call All
service (Singapore) is geo-blocked by Google ("User location is not
supported for the API use"), so it sends its Gemini calls here instead.

## Contract

- `POST /v1beta/models/<model>:generateContent` — the only proxied route.
  Requires header `X-Relay-Secret` equal to the `RELAY_SECRET` env var
  (else 401). The request body is forwarded verbatim to Google with
  `x-goog-api-key` set from the `GEMINI_API_KEY` env var; Google's status
  and body are returned verbatim. Everything else is 404.
- `GET /health` → `{ "ok": true }`.

Request/response bodies and the API key are never logged.

## Env

- `GEMINI_API_KEY` — Google AI Studio key (same key as the main service).
- `RELAY_SECRET` — shared secret the main service presents per request.
- `PORT` — set by the platform.
