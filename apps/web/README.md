# Ludora Web

The Ludora interface: Next.js App Router, React, TypeScript, next-intl,
Tailwind CSS, and shadcn/ui. Next renders the pages and acts as the server
boundary between the browser and the Nest API.

Set up the workspace with the [root README](../../README.md) first.

## Commands

Run from the repository root:

| Task | Command |
| --- | --- |
| Development server (port 3000) | `pnpm --filter web dev` |
| Production build and start | `pnpm --filter web build` then `pnpm --filter web start` |
| Lint, and fix what can be fixed | `pnpm --filter web lint`, `pnpm --filter web lint:fix` |
| Types | `pnpm --filter web exec next typegen && pnpm --filter web exec tsc --noEmit` |
| Unit and component tests | `pnpm --filter web test` |
| Browser tests | `pnpm --filter web test:e2e` |

Testing details are in [TESTING.md](TESTING.md).

## Environment

`apps/web/.env.local`, based on [`.env.example`](.env.example):

| Variable | Purpose |
| --- | --- |
| `API_URL` | Origin of the Nest API: `http://localhost:3001` locally, HTTPS in production. |
| `INTERNAL_API_SECRET` | The same 64-character hexadecimal secret as the API. |
| `SITE_URL` | Public origin for `robots.txt` and `sitemap.xml`. |

All three are server-only: never prefix them with `NEXT_PUBLIC_` or import them
into Client Components.

## Source organization

```text
src/
├── app/            # Routes, layouts, metadata, and route-level adapters
├── components/     # Shared UI (ui, buttons, typography, feedback, …)
├── config/         # Route, environment, theme, and form catalogs
├── features/       # Feature UI, hooks, actions, validation, and API calls
│   ├── games/      # Game catalog, shared match UI, audio, alerts, cards,
│   │               # and one folder per game
│   └── rooms/      # Lobby, room reads, presence, and the event stream client
├── hooks/          # Reusable client hooks
├── i18n/           # Locale routing and navigation helpers
├── lib/            # API client, session, storage, and utilities
└── messages/       # en.json and es.json
```

- `app` composes pages; behavior lives in its feature and reusable UI in
  `components`. [AGENTS.md](../../AGENTS.md) has the full conventions.
- Server-only modules import `server-only` and stay out of client graphs.
- Cache Components is enabled: Next can keep a hidden page mounted, so
  subscriptions and pending requests must clean up when hidden.

## Locales and preferences

Routes support `en` and `es`, with English as the default; use the helpers in
`i18n/navigation` to keep the locale. Keep the same keys in `en.json` and
`es.json`, sorted alphabetically at every level.

Preferences are stored per browser under the `ludora:` prefix: the theme
(`ludora:theme`, through next-themes), match sound and volume, and turn
notifications. The language uses the next-intl cookie.

## Branding

The logo and its light and dark palettes live in
[`ludora-logo.tsx`](src/components/branding/ludora-logo.tsx). After changing
them, regenerate the favicons and standalone logos in `public/branding` and
commit them with the change:

```bash
pnpm --filter web branding:generate
```

## How features work

- [Authentication and accounts](../../docs/auth.md)
- [Rooms](../../docs/rooms.md)
- [Real-time updates, sound, and turn alerts](../../docs/realtime.md)
- [Defend The Attack](../../docs/games/defend-the-attack.md)
- [Deployment on Vercel](../../docs/deployment.md#web-on-vercel)
