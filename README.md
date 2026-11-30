# Deeper-Mail

Static Cloudflare build of deepermail.com.

## Build

```bash
npm run build
```

Output: `dist/`

## Deploy

```bash
npm run deploy
```

## Telegram setup

The same bot can serve multiple sites. Add these as Cloudflare **secrets** (not files in Git):

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
npx wrangler secret put SITE_NAME
```

Optional:

```bash
npx wrangler secret put TELEGRAM_THREAD_ID
npx wrangler secret put SITE_CHAT_IDS
npx wrangler secret put TURNSTILE_SECRET_KEY
```

- `SITE_NAME` appears at the top of Telegram messages.
- `TELEGRAM_CHAT_ID` can be one chat or multiple chat IDs separated by commas/spaces.
- `TELEGRAM_THREAD_ID` sends into a topic in a Telegram supergroup.
- `SITE_CHAT_IDS` is JSON like `{"deepermail.com":"123456789","another.com":"987654321"}`.

Endpoints:

- `POST /api/contact`
- `POST /api/feedback`
- `POST /api/comment`

Forms are generated on the Contact page, FAQ page, and article pages.
