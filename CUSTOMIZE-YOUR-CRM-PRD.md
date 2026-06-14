# Make It Yours — Your CRM Customization PRD

You built the baseline: a button that saves Facebook people to a database you own. **This document turns that into a real CRM that actually converts** — a pipeline to move leads toward a sale, tags to segment them, notes and follow-ups so nobody falls through the cracks.

It's written as a **PRD** (Product Requirements Document — a plain-English spec). You answer the questions, then hand the filled-in PRD to Claude Code and say *"build this, one section at a time, and criticize + test each piece before moving on."*

> **The golden loop — use it on every change:** **Change → Criticize → Test (Playwright) → Fix.** Never accept "it should work." Make Claude re-read its own code, then prove it with a test before you trust it. This one habit is why your build won't fall apart.

---

## Part 1 — The interview (answer these; there are no wrong answers)

**Q1. What is your sales process?** List the stages a lead moves through, in order. Example:
`New → Messaged → Replied → Call Booked → Closed Won` (and a `Closed Lost`).
> Your stages: ________________________________________

**Q2. How do you label leads?** Pick a few tags you'd use to segment people. Example:
`Hot`, `Warm`, `Cold`, `Influencer`, `Referral`, `Course buyer`.
> Your tags: ___________________________________________

**Q3. What do you need to remember about each lead?** Example:
a note, a **follow-up date**, where they came from, their offer interest.
> Your fields: _________________________________________

**Q4. What single action moves a lead forward for you?** (This becomes the thing your CRM nudges you to do.) Example: *send a DM, book a call, send a resource.*
> Your key action: _____________________________________

**Q5. What does "winning" look like?** The one number you want to go up. Example:
*calls booked per week, replies per 50 saves, closed deals.*
> Your metric: _________________________________________

---

## Part 2 — What we're building (the spec)

Each feature below maps to one of your answers. Build them **in this order** — each is a small, safe addition on top of the last.

### Feature 1 — Pipeline stages (Q1)
**Goal:** every lead has a stage; you can move them along as they progress.
- **Database:** add a `stage` column to the `leads` table (default = your first stage).
- **API:** add `PATCH /leads/:id` (or `POST /leads/update`) that updates a lead's `stage`. Keep CORS on it.
- **UI:** in the on-page panel and the popup, each lead shows its stage with a dropdown (or ◀ ▶ buttons) to move it. On change, call the update endpoint and refresh.
- **Why it converts:** you stop losing track of who's where; you work the next step, not the whole list.

### Feature 2 — Tags (Q2)
**Goal:** segment leads so you can focus (e.g., DM all "Hot" today).
- **Database:** add a `tags` column (store a JSON array of tag strings).
- **Capture:** when you save someone (feed or profile), let you pick one or more tags first — or add them later from the panel.
- **UI:** show tag chips on each lead; add a tag **filter** at the top of the panel/popup.
- **Why it converts:** you act on the right 10 people instead of staring at 200.

### Feature 3 — Notes & follow-ups (Q3)
**Goal:** remember the context and never miss the next touch.
- **Database:** add `notes` (text) and `follow_up_at` (date) columns.
- **UI:** a note box per lead; a "Follow up on ___" date picker; the panel surfaces anyone **due today / overdue** at the top.
- **Why it converts:** the fortune is in the follow-up — this makes it automatic.

### Feature 4 — The "next action" nudge (Q4)
**Goal:** the CRM tells you the one thing to do next.
- A small banner/list in the panel: "**3 leads to message**, **2 follow-ups due**."
- Clicking a lead deep-links to their Facebook profile/DM so you can act in one click.

### Feature 5 — A simple dashboard (Q5)
**Goal:** see your one number and your pipeline at a glance.
- Counts per stage (e.g., New 12 · Messaged 8 · Replied 4 · Booked 2).
- Your win metric for this week.
- Optional: a tiny "leads added per day" sparkline.

> **Stretch (only if there's time / for later):** a kanban board view (drag leads between stages), CSV export, push a "Won" lead to an email tool or webhook. These are exactly how the baseline grows into something like a full product.

---

## Part 3 — How to build it with Claude Code (plain English)

You don't write code. You hand Claude this PRD and drive it one feature at a time:

1. *"Read CUSTOMIZE-YOUR-CRM-PRD.md. Build **Feature 1 (pipeline stages)** only. Add the DB column with a migration, the update endpoint with CORS, and the stage dropdown in the panel and popup. Then **criticize your own work** and **write a Playwright test** that saves a lead, moves its stage via the API, and confirms GET shows the new stage. Run the test. Don't tell me it works until the test passes."*
2. Reload the extension, refresh Facebook, try it yourself.
3. Repeat for Feature 2, then 3, then 4, then 5 — **one at a time.**

After each feature, tell Claude: *"Update MEMORY.md with what changed and why."*

---

## Part 4 — The criticize & debug loop (do this every single time)

This is the most important part. For **every** feature:

1. **Change** — Claude builds the one feature (nothing else).
2. **Criticize** — Claude re-reads its own code and answers: *What would make this fail? Did I add CORS? Did I escape user data? Does the migration run cleanly? What happens with a missing/duplicate value?* It fixes what it finds **before** saying done.
3. **Test (Playwright)** — Claude writes and runs a test that proves the feature against the real API (save → change → read back). If it can't prove it, it isn't done.
4. **Fix** — if anything fails (or you hit an error in Chrome), **paste the red error to Claude and say "fix it."** Watch it debug itself.

**When something breaks in Chrome (it will):**
- Button/feature missing → refresh the Facebook tab (content scripts load on fresh page loads), confirm you're on the right page type.
- Save/update fails silently → check `API_URL` and the worker's **CORS** headers first (the #1 cause).
- The `[MyCRM]` console logs (F12) tell you exactly which step stopped — read them, paste them to Claude.

> Breaking and fixing isn't failure. It **is** the skill. Every feature you add this way, you'll trust — because you proved it.

---

## Part 5 — Self-criticism of THIS plan (so you go in clear-eyed)

- **Scope vs. time:** all 5 features in one sitting is a lot. If you're new, ship **Feature 1 + 2** and stop — that alone is a real, useful CRM. The rest is your roadmap.
- **Pages vs. people:** the baseline's button also appears on Business Pages (Facebook makes them hard to tell apart). For a pipeline focused on *people*, add a "type" tag or just delete the occasional Page lead — don't let it block you.
- **Don't over-build the UI:** a dropdown and a few chips beat a fancy kanban you can't finish. Working and simple converts more than pretty and broken.
- **One source of truth:** keep all lead changes going through the API (so your data is owned and synced), not just in the browser.

Build small, criticize hard, test everything, and you'll have a Facebook CRM that's *yours* — and that actually moves people toward a sale.
