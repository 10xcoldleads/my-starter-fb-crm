# Set Up Your Facebook CRM (5 minutes)

You own this app. This sets it up on **your** Cloudflare account, for free. You'll mostly just talk to Claude Code — it runs the commands.

**You need:** Claude Code (or Codex), Node.js, Google Chrome, and a free Cloudflare account (verify the email!).

---

## The easy way — let Claude Code do it

1. Open this folder in Claude Code:
   ```
   cd my-facebook-crm
   claude
   ```
2. Paste this one line and press Enter:

   > **Read CLAUDE.md and set up my CRM end to end: install dependencies, install Playwright, log me into Cloudflare, create + deploy the database and worker, wire the live URL into the extension, run the Playwright test to prove it works, then give me the steps to load the extension into Chrome. Explain each step and criticize your work before saying done.**

3. Answer the one prompt it gives you (click **Allow** when the Cloudflare login page opens).
4. When it finishes, it'll tell you to load the extension — do that (below), refresh Facebook, and start saving leads.

That's it. Claude installs everything (including Playwright), creates your database, deploys your API, wires it up, and tests it.

---

## Load the extension into Chrome (30 seconds)
1. Open `chrome://extensions`
2. Turn on **Developer Mode** (top-right)
3. Click **Load Unpacked** (top-left) → select the **`extension`** folder
4. Go to Facebook and **refresh the page**

You'll see:
- A round **CRM** button (bottom-left, every page) → opens your leads panel
- **+ CRM** pills next to people in your **feed, comments, and reactions/likes lists**
- **Save to CRM** on a person's profile

---

## The manual way (if you'd rather run it yourself)
```bash
npm run setup                 # installs deps + the Playwright browser
npx wrangler login            # click Allow in the browser
cd api
npx wrangler d1 create crm-db # copy the database_id into wrangler.toml
npx wrangler d1 execute crm-db --remote --file=./schema.sql
npx wrangler deploy           # copy the https://….workers.dev URL
# paste that URL into API_URL in extension/content.js AND extension/popup.js
cd ..
API_URL="https://your-worker.workers.dev" npx playwright test   # should pass
```

---

## Make it yours
Once it's running, see **`CUSTOMIZE-YOUR-CRM-PRD.md`** to add a sales **pipeline**, **tags**, notes, and follow-ups — turning this from a lead list into a CRM that converts. You just answer 5 questions and tell Claude to build it (one feature at a time, criticizing + testing each).

## When something breaks
Copy the red error text, paste it to Claude Code, and say **"fix this."** That's the whole skill — change it, criticize it, test it, fix it.

---

## Want to learn to build stuff like this?
This is exactly what we do in the **ClawRevOps community** — build and own your own software with AI. Come go deeper:

### 👉 [join.clawrevops.ai](https://join.clawrevops.ai)
