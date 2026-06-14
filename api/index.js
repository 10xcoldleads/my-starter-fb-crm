// ============================================================================
// My Facebook CRM — Cloudflare Worker (your free API on the internet)
// Two jobs:
//   POST /leads  -> save a lead to your D1 database
//   GET  /leads  -> return every lead you've saved
// ----------------------------------------------------------------------------
// CORS is the part beginners always miss. Your button lives on facebook.com and
// calls THIS worker on workers.dev — that's a "cross-origin" request, and the
// browser blocks it unless the worker sends these headers back. Don't delete them.
//
// ⚠️ SECURITY — this API has NO authentication on purpose, to keep the first build
// simple. Anyone who learns your *.workers.dev URL can read or add leads, and with
// "Allow-Origin: *" any website you visit could read them. That's fine while you're
// learning, but BEFORE you store real people's data, lock it down — see "Security"
// in README.md (add a bearer token as a Worker secret, or put Cloudflare Access in
// front). This is a great "Your Turn" upgrade.
// ============================================================================

const CORS = {
  "Access-Control-Allow-Origin": "*", // NOTE: open to all — see the security warning above
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default {
  async fetch(request, env) {
    // The browser sends a preflight "OPTIONS" request first. Answer it.
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS });
    }

    const url = new URL(request.url);

    // ---- SAVE A LEAD -------------------------------------------------------
    if (url.pathname === "/leads" && request.method === "POST") {
      let lead;
      try {
        lead = await request.json();
      } catch {
        return json({ error: "Body must be JSON" }, 400);
      }
      if (!lead.fbId || !lead.name) {
        return json({ error: "fbId and name are required" }, 400);
      }

      // Upsert: if we've seen this fbId before, just refresh the details.
      await env.DB.prepare(
        `INSERT INTO leads (fb_id, name, profile_url, profile_pic, source, created_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(fb_id) DO UPDATE SET
           name        = excluded.name,
           profile_url = excluded.profile_url,
           profile_pic = excluded.profile_pic`
      ).bind(
        String(lead.fbId).slice(0, 256),
        String(lead.name).slice(0, 200),
        cleanUrl(lead.profileUrl),   // store only http(s) URLs — never javascript:/data:
        cleanUrl(lead.profilePic),
        String(lead.source || "facebook").slice(0, 32)
      ).run();

      return json({ ok: true }, 200);
    }

    // ---- READ ALL LEADS ----------------------------------------------------
    if (url.pathname === "/leads" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        `SELECT * FROM leads ORDER BY created_at DESC`
      ).all();
      return json({ leads: results }, 200);
    }

    return json({ error: "Not found" }, 404);
  },
};

// Keep only real http(s) URLs (bounded length). Anything else (javascript:,
// data:, junk, non-strings) is stored as null so it can never become an XSS sink.
function cleanUrl(u) {
  if (typeof u !== "string" || u.length > 2048) return null;
  try { const x = new URL(u); return (x.protocol === "https:" || x.protocol === "http:") ? x.href : null; }
  catch { return null; }
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}
