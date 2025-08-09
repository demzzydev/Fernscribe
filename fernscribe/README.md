# Fernscribe

## Fernscribe MVP

Transcription that nails diarization & editing. Next.js (App Router), Clerk, Prisma (Postgres), Vercel Blob, Stripe, AssemblyAI.

### Quickstart

1. Copy `.env.example` to `.env.local` and fill values
2. Install deps: `npm install`
3. Push schema: `npx prisma db push`
4. Run dev: `npm run dev`

### Key routes

- POST `/api/upload/signed-url`
- POST `/api/jobs/transcribe`
- GET `/api/jobs/:id/status`
- GET `/api/transcripts/:id`
- POST `/api/transcripts/:id/cleanread`
- POST `/api/exports/:id` with `{ format: 'srt'|'vtt'|'docx'|'txt', clean?: boolean }`
- POST `/api/stripe/checkout` | `/api/stripe/webhook`

### Notes

- ASR provider: AssemblyAI with speaker labels & disfluencies
- Clean-Read removes filler words client/server-side
- Exports: SRT, VTT, DOCX, TXT (+ watermark link)
- Shareable public link: `/t/[publicToken]`

## Integrations

- Slack slash command: set `SLACK_SIGNING_SECRET` and `SLACK_BOT_TOKEN`. Endpoint: `/api/integrations/slack/slash`.
- Chrome MV3 extension scaffold in `extensions/chrome/`. Set base URL via `chrome.storage.sync` key `FERNSCRIBE_BASE_URL` (defaults to `https://app.fernscribe.com`).
- Google Drive import endpoint: `POST /api/integrations/drive/import` with `{ fileId, accessToken }` from Drive Picker OAuth.

## Development

- Install deps and run:
  - `npm install`
  - `npm run dev`

## Testing

- Unit tests use Vitest: `npm run test`