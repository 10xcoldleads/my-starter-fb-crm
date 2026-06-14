# CLAUDE.md — My Facebook CRM

Rules + setup runbook for Claude Code in this project. Claude reads this automatically every session.

---

## 🚀 SETUP (run this once, on first handoff)

When the user says **"set up my CRM"** (or similar), run these steps **in order**. Explain each in one plain-English sentence before running it, read each command's real output, and **criticize + verify** before moving on. Assume the user already has Claude Code and Node.js installed.

1. **Install dependencies** (Playwright tester + Cloudflare's `wrangler`, both local to this project):
   `npm install`
2. **Install the Playwright browser** (the robot that tests the app):
   `npx playwright install chromium`
3. **Log the user into Cloudflare** — run `npx wrangler login`, tell them a browser will open and to click **Allow**, then confirm with `npx wrangler whoami` (should print their email). If it fails, the usual cause is an unverified Cloudflare email — have them verify it and retry.
4. **Create the database:** `cd api && npx wrangler d1 create crm-db`. Read the printed `database_id` and write it into `api/wrangler.toml` (replace `PASTE_YOUR_DATABASE_ID_HERE`).
5. **Apply the schema:** `npx wrangler d1 execute crm-db --remote --file=./schema.sql` (from `api/`).
6. **Deploy the Worker:** `npx wrangler deploy` (from `api/`). Read the live `https://….workers.dev` URL.
7. **Wire the live URL** into `API_URL` in **both** `extension/content.js` and `extension/popup.js` (replace `https://YOUR-WORKER-URL.workers.dev`).
8. **Prove it works:** `API_URL="<the live url>" npx playwright test` — confirm the save/read/CORS tests pass. If a test fails, read the error, fix it, re-run. Don't say "done" until it's green.
9. **Tell the user to load the extension:** open `chrome://extensions` → turn on **Developer Mode** → **Load Unpacked** → select the `extension` folder → **refresh Facebook**. They'll see a round **CRM** button (bottom-left) on every page, **+ CRM** pills next to people in the feed/comments/reactions, and **Save to CRM** on profiles.
10. **Update MEMORY.md** with a dated line noting the setup ran and the live URL.

> Tip for the user: after setup you just talk — "make the buttons green," "add a tag field," "it's not saving, debug it." Claude edits and re-deploys.

---

## What this project is
A Facebook Leads CRM in two folders:
- `extension/` — a Chrome extension (Manifest V3). `content.js` injects a "+ CRM" pill next to people **everywhere they appear** (feed & group post authors, comment threads, reactions/likes/members dialogs) and a "Save to CRM" button on profiles; `popup.html`/`popup.js` + an on-page panel list saved leads.
- `api/` — a Cloudflare Worker (`index.js`) with a D1 database. `POST /leads` saves, `GET /leads` reads. `schema.sql` defines the `leads` table.

## How we work (do this every time)
1. **Criticize before "done."** Re-read the code you just wrote, ask "what would make this fail?", fix it, *then* say it works. Never present unverified work as finished.
2. **Test it.** For any behavior change, write/run a Playwright test (or verify in the browser) before claiming success.
3. **Keep MEMORY.md.** After any build/fix/change, append a dated one-line note (what + why).
4. **Explain before you run.** One plain-English sentence before each command. The user is a beginner.

## Hardcoded Facebook logic — durable selectors, do NOT change to CSS classes
Facebook randomizes CSS class names; never select by class. Use:
- **A person from a link** (`personFromAnchor`): `profile.php?id=<digits>` = a person; else `facebook.com/<username>` minus a reserved-word list; **group member** links `/groups/<id>/user/<id>` → treat as `profile.php?id=<id>`. Reject UI words (like, reply, share, follow, message…), timestamps, and names not starting with a letter (length 2–50).
- **Name on a profile:** `[role="main"] h1` (strip trailing "Verified account" / anything after "·").
- **Profile photo:** real photos come from **`scontent`** (NOT `static.xx`, which is emoji). Prefer a url containing **`t39.30808-1`** (the profile-photo path; `-6` is post photos). Read from `<img>` AND `<svg><image>` (xlink:href/href/src). For a person in a comment/reaction, the photo can be ~8 DOM levels above their name link — walk up ~12 levels (`avatarNear`). **Never use `og:image`** (logged-in FB removes it).
- **Surfaces:** scan `[aria-posinset]` posts (authors), nested `[role="article"]` (commenters), and `[role="dialog"]` >200px that isn't a composer (reactions/likes/members).
- **Duplicate guard:** a `window.__MYCRM_LOADED_V…__` flag at the top; one pill per link via `anchor.dataset.mycrmPill`.
- **Mobile exit:** bail if hostname starts with `m.`/`mbasic.`/`touch.`/`mobile.`.
- **SPA re-scan:** Facebook navigates without reloading — re-scan every ~1.5s; idempotent so it's safe.
- **No Page guard:** Facebook makes people and Business Pages look identical (same URLs/labels), so the button can appear on the odd Page — that's the accepted trade-off (tightening it is a customization task).

## Worker rules
- Send CORS headers on **every** response and answer the `OPTIONS` preflight. Missing CORS = saves fail silently. (`Access-Control-Allow-Origin: *`, `Methods: GET, POST, OPTIONS`, `Headers: Content-Type`.)
- `POST /leads` requires `fbId` and `name` (else 400); upsert on `UNIQUE(fb_id)`.
- After deploy, put the live URL into `API_URL` in **both** `content.js` and `popup.js`.

## CSP & safety
- Escape every lead field before putting it in HTML (Facebook data is untrusted).
- **Never use inline event handlers** (`onerror="…"`, `onclick="…"`) on Facebook — its Content-Security-Policy blocks them and floods the console. Attach with `addEventListener` after setting innerHTML.
- **URLs:** only ever render or store `http(s)` URLs — escaping does NOT stop a `javascript:` href. Use the `safeUrl()` helper (client) for any `href`/`src` from lead data, and `cleanUrl()` (worker) before storing `profile_url`/`profile_pic`. Already wired in `content.js`, `popup.js`, and `api/index.js`.
- **API auth:** the Worker is intentionally unauthenticated for the first build. If the user wants to store real data, offer to add a bearer-token check (`env.API_TOKEN` Worker secret + an `Authorization` header on every extension fetch). Don't claim the API is "secure" — it's open by default.

## Commands (run via `npx` — they're installed locally)
- DB: `cd api && npx wrangler d1 create crm-db` → paste id into `wrangler.toml`
- Schema: `npx wrangler d1 execute crm-db --remote --file=./schema.sql`
- Deploy: `npx wrangler deploy` · Logs: `npx wrangler tail` · Local test server: `npx wrangler dev --local`
- Tests: `npx playwright test`
