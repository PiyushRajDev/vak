# वाक् Vāk

**Speak your language. Hear theirs.**

Vāk is a live voice room where everyone speaks their own language and hears everyone else in theirs. Built for the Gnani Great Indian AI Internship Challenge on Gnani's Prisma (speech recognition) and Timbre (speech synthesis).

[Live demo](https://vak-amber.vercel.app/) · [Demo video](https://www.loom.com/share/1179e49f73364b8da8fcd3a424133985) · Source: this repository

## The problem

A conversation needs a shared language before it can start. India has 22 scheduled languages, and a family call across states, a team spread over the country or a classroom with mixed first languages usually defaults to English. The person who thinks fastest in Tamil or Bengali ends up translating in their head.

## The solution

Open a room, pick the language you speak and the one you want to hear, and share the room code. Say something in Hindi: one listener hears it spoken in Tamil, another in Kannada, a moment later. Every screen also shows the original and the translated text, with a live caption on the speaker's tile. Nobody changes how they talk.

## How it works

```
Speaker's mic -> Gnani Prisma     (speech to text)
              -> Sarvam Translate (translation)
              -> Gnani Timbre     (text to speech)
              -> each listener hears their own language
```

One utterance is translated once per distinct listener language, then spoken to the listeners who chose it. Rooms run over WebSockets from a Node.js backend, and the frontend is built with Vite.

## What's in the product

- 10 Indian languages, plus English
- Meeting-style rooms: participant tiles with a speaking indicator, a conversation panel with original and translated text, and clear mic and connection states
- Runs in the browser with no sign-up
- Deployed on free tiers, with the frontend on Vercel

## Design decisions

- **Nothing is stored.** Rooms live in memory. Audio and transcripts are never written to disk, a database or the server logs.
- **Tokens stay private.** The participant token lives only in browser memory, never in URLs, room codes or logs.
- **Hardened by default.** WebSocket messages are validated against an allowlist, origins are checked, and room creation and joins are rate limited. Rooms nobody is connected to are removed after 30 minutes. A listener who falls about 10 seconds behind has audio skipped rather than queued without limit.
- **Cheap to run.** A 22-call test (4 speech-to-text, 18 text-to-speech) used 2.38 of the 5,000 programme credits.

## Try it

1. Open the live demo, choose **Create a room**, pick your languages and share the code.
2. Join from a second device and choose a different language.
3. Use headphones. The free-tier server can take about a minute to wake on the first visit.

## Run it locally

You need Node 22, a [Gnani](https://gnani.ai) key for speech and a [Sarvam](https://www.sarvam.ai) key for translation.

```bash
cd backend && cp .env.example .env   # add your keys
npm install && npm run dev           # http://localhost:8000

cd frontend && npm install
npm run dev                          # http://localhost:5173
```

Browsers only allow microphone access on `localhost` or over HTTPS. To join from a phone on the same network, create a certificate with [mkcert](https://github.com/FiloSottile/mkcert):

```bash
cd frontend && mkdir -p certs
mkcert -key-file certs/key.pem -cert-file certs/cert.pem localhost <your-LAN-IP>
```

`certs/` is ignored by git. Keep it that way, because the key is private.

## Tests

`npm test` in `backend` covers room rules, tokens and admin rights, WebSocket access, rate limits and audio framing. `npm test` in `frontend` checks that every audio chunk is scheduled exactly once. Both run in CI and need no API keys.

The scripts in `backend/scripts` call the real providers and spend credits, so they are run by hand. The ones that use `/ws/stt` need `ENABLE_STT_LAB=1`.

## Known limits

- Rooms live in one process. Restarting the server ends every call, and running a second instance would need shared room state.
- `RoomPresence.tsx` is about 2,000 lines and handles sockets, microphone and playback together. It is the next thing to split up.
- There is no automated end-to-end test with real speech.

## Built by

Piyush Raj · [GitHub](https://github.com/PiyushRajDev) · [Oasix](https://oasix.in), an autonomous AI marketing operator I'm building.
