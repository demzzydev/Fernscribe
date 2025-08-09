# Fernscribe

## Integrations

- Slack slash command: set `SLACK_SIGNING_SECRET` and `SLACK_BOT_TOKEN`. Endpoint: `/api/integrations/slack/slash`.
- Chrome MV3 extension scaffold in `extensions/chrome/`. Set base URL via `chrome.storage.sync` key `FERNSCRIBE_BASE_URL` (defaults to `https://app.fernscribe.com`).

## Development

- Install deps and run:
  - `npm install`
  - `npm run dev`

## Testing

- Unit tests use Vitest: `npm run test`