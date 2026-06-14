# My Starter FB CRM

A **Facebook Leads CRM you own** — a Chrome extension + a Cloudflare Worker + a D1 database. It drops a **"+ CRM"** button next to people in your **feed, comments, and reactions/likes lists**, and saves them to a database **you control**, for **$0/month**.

No subscriptions. No vendor lock-in. You own the code and the data.

---

## 🚀 Want to learn to build software like this?

This is the kind of thing we build, live, in the **ClawRevOps community**. Come learn to build and own your own tools with AI:

### 👉 **[join.clawrevops.ai](https://join.clawrevops.ai)**

Whether you built this in our workshop or just found it — that's where you go deeper.

---

## Set it up (5 minutes)

You'll mostly just **talk to Claude Code** — it runs the commands. Full steps in **[`SETUP.md`](SETUP.md)**, but the short version:

1. Open this folder in Claude Code (`claude`).
2. Paste the kickoff line from `SETUP.md` — Claude installs everything (incl. Playwright), creates + deploys your database and API, wires it up, and tests it.
3. Load the `extension/` folder into Chrome (`chrome://extensions` → Developer Mode → Load Unpacked), refresh Facebook, and start saving leads.

**You need:** Claude Code (or Codex), Node.js, Chrome, and a free Cloudflare account.

## What's inside
```
extension/   the Chrome extension (the buttons + the on-page leads panel)
api/         the Cloudflare Worker (your API) + the D1 schema
tests/       a ready-made Playwright test
SETUP.md     how to stand it up
CLAUDE.md    project rules + the setup runbook Claude follows
CUSTOMIZE-YOUR-CRM-PRD.md   turn this into a real pipeline/tagging CRM
```

## Make it yours
Once it runs, open **[`CUSTOMIZE-YOUR-CRM-PRD.md`](CUSTOMIZE-YOUR-CRM-PRD.md)** to add a sales **pipeline**, **tags**, notes, and follow-ups — turning a lead list into a CRM that converts. Answer 5 questions, then have Claude build it one feature at a time (criticize + test each).

## ⚠️ Security — read before you store real leads
To keep the first build simple, **the API has no login.** Anyone who learns your `*.workers.dev` URL can read or add leads. That's fine while you're learning with test data — but **before you store real people's info, lock it down.** The easiest hardening (a great next exercise — just ask Claude to do it):

1. **Add a secret token:** `cd api && npx wrangler secret put API_TOKEN` (type any long random string).
2. **Check it in the Worker:** reject any request whose `Authorization: Bearer <token>` header doesn't match `env.API_TOKEN`.
3. **Send it from the extension:** add the same header to every `fetch` in `content.js`/`popup.js`.

The XSS and input-validation hardening (only `http(s)` URLs are ever stored or rendered — never `javascript:`) is already built in.

## The four ideas that carry over to anything you build
1. **Own your stack.** No code + no database = no business.
2. **Use AI as an agent, not a search engine.** Give it context, rules, memory, and terminal access.
3. **Criticize before you ship**, and **prove it with a test.**
4. **Build in public** — the community accelerates your learning faster than any course.

---

Built with the **[ClawRevOps community →  join.clawrevops.ai](https://join.clawrevops.ai)**. Come build the next one with us.
