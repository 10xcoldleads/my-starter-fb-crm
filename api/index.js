// ============================================================================
// My Facebook CRM — Cloudflare Worker (your free API on the internet)
// Two jobs:
//   POST /leads  -> save a lead to your D1 database
//   GET  /leads  -> return every lead you've saved
// ----------------------------------------------------------------------------
// CORS is the part beginners always miss. Your button lives on facebook.com and
// calls THIS worker on workers.dev — that's a "cross-origin" request, and the
// browser blocks it unless the worker sends these headers back. Don't delete them.
// ============================================================================

const CORS = {
  "Access-Control-Allow-Origin": "*", // any page may call this API (no login here)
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
        String(lead.fbId),
        String(lead.name),
        lead.profileUrl || null,
        lead.profilePic || null,
        lead.source || "facebook"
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

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}
