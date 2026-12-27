# LangPlayer forms Worker (Telegram middleman)

The website stays on GitHub Pages. Only form sending goes:
**form → this Worker → Telegram**. The bot token lives only as a
Cloudflare secret — never in the website, GitHub, or chat.

## Safe order — do not revoke first

Revoking kills the old token instantly, so forms break until the new
token is in place. Do it in this order:

### 1. Free Cloudflare account + deploy this Worker
1. Sign up free at https://dash.cloudflare.com/sign-up (email + password).
2. Workers & Pages → Create → Worker → name it `langplayer-forms` → Deploy.
3. Edit code → replace the sample code with `worker/src/index.js` from
   this repo → Deploy. (Or with Wrangler: `cd worker && npx wrangler deploy`.)
4. Note your Worker address, like
   `https://langplayer-forms.YOUR-SUBDOMAIN.workers.dev`.
5. Rate limit: deploying with Wrangler uses `wrangler.toml` (5/min per IP).
   Dashboard-only deploys skip it; honeypot + length limits still apply.

### 2. Point the website at the Worker (screenshot first, then push)
Put the Worker address in `assets/js/config.js` as `FORM_ENDPOINT`
(replacing `YOUR-SUBDOMAIN`), show screenshots, then push/merge.
The old token is already removed from `config.js` in this change.

### 3. Revoke the old token, put the NEW token only in Cloudflare
1. Telegram → @BotFather → `/mybots` → @langplayer_bot → API Token →
   **Revoke current token**. BotFather shows the new token once.
2. Cloudflare → Workers & Pages → `langplayer-forms` → Settings →
   Variables and Secrets → add secret `TELEGRAM_BOT_TOKEN` = new token.
3. Add secret `TELEGRAM_CHAT_ID` = the owner's private chat id with
   @langplayer_bot (the number previously in `config.js`).
4. Never paste the new token into GitHub, the website, or chat.

### 4. Test
Send one feedback form and one sponsor form on the live site.
Both should arrive in Telegram. If a form says "not sent", it offers a
prefilled GitHub issue instead — nothing is silently lost.

## Guards in the Worker
- Only accepts the LangPlayer site origin (plus localhost for testing).
- Honeypot field silently drops bots; field lengths are capped.
- Rate limit 5 sends/minute/IP (Wrangler deploy).
- Only `feedback` / `sponsor` kinds with required fields are forwarded.
