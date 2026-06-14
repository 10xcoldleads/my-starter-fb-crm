// ============================================================================
// My Facebook CRM — content script  (v1.3: robust detection, verified on real FB)
// Three things appear on Facebook:
//   1) A round "CRM" toggle (bottom-left) on EVERY Facebook page — opens a panel
//      that lists your saved leads right on the page. (Your pop-out.)
//   2) A "Save to CRM" button (bottom-right) on a person's profile.
//   3) A toolbar popup (popup.html) when you click the extension icon.
// ----------------------------------------------------------------------------
// It LOGS to the console (F12) so nothing fails silently. The toggle always
// shows, so if you see it the extension is injecting correctly.
// ============================================================================

(() => {
  // ---- CONFIG ----
  const API_URL = "https://YOUR-WORKER-URL.workers.dev";
  const BUTTON_TEXT = "Save to CRM";
  const BUTTON_COLOR = "#1877f2";
  const log = (...a) => console.log("%c[MyCRM]", "color:#1877f2;font-weight:bold", ...a);

  if (window.__MYCRM_LOADED_V18__) { log("already loaded, skipping duplicate"); return; }
  window.__MYCRM_LOADED_V18__ = true;
  log("content script loaded on", location.href);

  const host = location.hostname;
  if (/^(m|mbasic|touch|mobile)\./.test(host)) { log("mobile/basic Facebook — disabled"); return; }

  // URL segments that are NOT a person's profile.
  const RESERVED = /^(profile\.php|groups|watch|marketplace|messages|notifications|settings|events|gaming|friends|bookmarks|pages|home|me|story\.php|photo|reel|reels|live|games|saved|search|sharer|permalink\.php|media|public|policies|help|login|recover)$/i;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Only allow http(s) URLs — escaping alone does NOT stop a `javascript:` href.
  const safeUrl = (u) => { try { const x = new URL(u); return (x.protocol === "https:" || x.protocol === "http:") ? x.href : ""; } catch { return ""; } };

  // ---------- PROFILE DETECTION (for the Save button) ----------
  // We show the button on any profile-shaped URL where we can read a name.
  // NOTE: reliably telling a person from a Business Page is hard (Facebook uses
  // the same /<name> URLs and the same "Follow"/"Message"/"Like" labels for
  // both, and "Like" appears on every post). So we keep it simple and inclusive
  // here. Tightening this is a great "Your Turn" exercise — see YOUR-TURN.md.
  function getProfile() {
    const href = location.href;
    let fbId = null, username = null, isPhp = false;

    const idMatch = href.match(/\/profile\.php\?id=(\d+)/);
    if (idMatch) {
      fbId = idMatch[1]; isPhp = true;
    } else {
      const vanity = href.match(/facebook\.com\/([a-zA-Z][a-zA-Z0-9.]{1,50})(?:[\/?#]|$)/);
      if (!vanity) { log("not a profile URL — no Save button here"); return null; }
      if (RESERVED.test(vanity[1])) { log("reserved word, not a profile:", vanity[1]); return null; }
      username = vanity[1]; fbId = username;
    }

    const main = document.querySelector('[role="main"]');
    if (!main) { log("no [role=main] yet (page still loading?)"); return null; }

    const h1 = main.querySelector("h1") || document.querySelector("h1");
    let name = h1 ? (h1.textContent || "").trim() : "";
    name = name.replace(/\s*Verified account\s*$/i, "").replace(/\s*·.*$/, "").trim();
    if (!name || name.length < 2 || name.length > 80) { log("no usable name in h1 (got:", JSON.stringify(name), ")"); return null; }

    const profileUrl = isPhp ? `https://www.facebook.com/profile.php?id=${fbId}` : `https://www.facebook.com/${username}`;
    const profile = { fbId, name, profileUrl, profilePic: getProfilePic(main, name) };
    log("detected profile:", profile);
    return profile;
  }

  // Facebook serves real photos from scontent/fbcdn, and renders avatars as
  // either <img> OR <svg><image>. We look at both, require a CDN url, and prefer
  // an avatar-sized image whose alt matches the person's name.
  function imgSrc(el) {
    return el.getAttribute("xlink:href") || el.getAttribute("href") || el.getAttribute("src") || "";
  }
  function getProfilePic(main, name) {
    const first = (String(name).split(" ")[0] || "").toLowerCase();
    let nameMatch = null, anyAvatar = null;
    for (const el of main.querySelectorAll("img, image")) {
      const src = imgSrc(el);
      if (!/scontent|fbcdn/.test(src)) continue; // a real photo, not an icon/data-uri
      const r = el.getBoundingClientRect();
      const avatarSized = r.width >= 40 && r.width <= 240 && Math.abs(r.width - r.height) <= 24;
      if (!avatarSized) continue;
      // Real profile photos live under /t39.30808-1/. Post images are /-6/.
      // Prefer an actual profile photo over any picture whose alt happens to
      // mention the person (e.g. "May be an image of <name>").
      if (/t39\.30808-1\//.test(src)) return src;
      const alt = (el.getAttribute("alt") || "").trim().toLowerCase();
      if (first && alt.includes(first) && !nameMatch) nameMatch = src;
      if (!anyAvatar) anyAvatar = src;
    }
    return nameMatch || anyAvatar;
  }

  // ---------- 1) THE SAVE BUTTON (profile only) ----------
  function injectSaveButton() {
    if (document.getElementById("mycrm-btn")) return;
    const profile = getProfile();
    if (!profile) return;
    const btn = document.createElement("button");
    btn.id = "mycrm-btn";
    btn.textContent = BUTTON_TEXT;
    btn.style.cssText = "position:fixed;bottom:24px;right:24px;z-index:2147483647;background:" + BUTTON_COLOR +
      ";color:#fff;border:none;border-radius:10px;padding:12px 18px;font:600 14px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35)";
    btn.addEventListener("click", () => saveLead(profile, btn));
    document.body.appendChild(btn);
    log("✓ Save button injected for", profile.name);
  }

  async function saveLead(profile, btn) {
    btn.textContent = "Saving…"; btn.disabled = true;
    try {
      const res = await fetch(API_URL + "/leads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profile, source: "facebook" }),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      btn.textContent = "✓ Saved"; btn.style.background = "#16a34a";
      log("saved:", profile.name);
      if (document.getElementById("mycrm-panel")?.style.display === "block") loadLeads();
    } catch (err) {
      btn.textContent = "✗ Error (see console)"; btn.style.background = "#dc2626"; btn.disabled = false;
      log("SAVE FAILED:", err.message, "— check API_URL and the worker's CORS");
    }
  }

  // ---------- 2) THE TOGGLE + ON-PAGE PANEL (always present) ----------
  function injectToggleAndPanel() {
    if (document.getElementById("mycrm-toggle")) return;
    const toggle = document.createElement("button");
    toggle.id = "mycrm-toggle";
    toggle.textContent = "CRM";
    toggle.title = "Open My Facebook CRM";
    toggle.style.cssText = "position:fixed;bottom:24px;left:24px;z-index:2147483647;width:52px;height:52px;border-radius:50%;background:" +
      BUTTON_COLOR + ";color:#fff;border:none;font:700 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35)";

    const panel = document.createElement("div");
    panel.id = "mycrm-panel";
    panel.style.cssText = "position:fixed;bottom:88px;left:24px;z-index:2147483647;width:300px;max-height:60vh;overflow:auto;display:none;" +
      "background:#0f1117;color:#e8e8e8;border:1px solid #2a2f3a;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.5);font:14px system-ui,sans-serif";
    panel.innerHTML =
      '<div style="padding:12px 14px;background:' + BUTTON_COLOR + ';color:#fff;font-weight:700;border-radius:12px 12px 0 0">My Facebook CRM</div>' +
      '<div id="mycrm-panel-body" style="padding:10px 14px">Loading…</div>' +
      '<a href="https://join.clawrevops.ai" target="_blank" rel="noopener" style="display:block;padding:9px 14px;border-top:1px solid #1c1f27;color:#4a9eff;font-size:11px;text-decoration:none">Learn to build apps like this → join.clawrevops.ai</a>';

    toggle.addEventListener("click", () => {
      const open = panel.style.display === "block";
      panel.style.display = open ? "none" : "block";
      if (!open) loadLeads();
    });

    document.body.appendChild(panel);
    document.body.appendChild(toggle);
    log("✓ CRM toggle + panel injected (shows on every Facebook page)");
  }

  async function loadLeads() {
    const body = document.getElementById("mycrm-panel-body");
    if (!body) return;
    body.textContent = "Loading…";
    try {
      const res = await fetch(API_URL + "/leads");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const { leads } = await res.json();
      if (!leads.length) { body.innerHTML = '<div style="color:#9aa4b2">No leads yet. Open a profile and click “Save to CRM.”</div>'; return; }
      body.innerHTML = leads.map(l =>
        '<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #1c1f27">' +
        '<img src="' + esc(safeUrl(l.profile_pic)) + '" style="width:34px;height:34px;border-radius:50%;object-fit:cover;background:#333"/>' +
        '<div><div style="font-weight:600">' + esc(l.name) + '</div>' +
        '<a href="' + esc(safeUrl(l.profile_url) || "#") + '" target="_blank" rel="noopener" style="color:#4a9eff;font-size:12px;text-decoration:none">Open profile →</a></div></div>'
      ).join("");
      // Hide broken avatars WITHOUT an inline onerror — Facebook's CSP blocks
      // inline event handlers, so we attach the listener the CSP-safe way.
      body.querySelectorAll("img").forEach((img) =>
        img.addEventListener("error", () => { img.style.visibility = "hidden"; }));
    } catch (err) {
      body.innerHTML = '<div style="color:#dc2626">Couldn’t reach your API. Check the URL.</div>';
      log("panel load failed:", err.message);
    }
  }

  // ---------- 3) CAPTURE PEOPLE EVERYWHERE THEY APPEAR ----------
  // Most leads are added while scrolling — so we drop a small "+ CRM" pill next
  // to a person ANYWHERE they show up: feed & group post authors, comment
  // threads, and the reactions/likes/members lists that open in a dialog.
  // (These are the exact surfaces your production app captures from.)

  // Action/UI words that are never names.
  const SKIP_TEXT = new Set(["like","reply","hide","share","see more","view more","comment","love","haha","wow","sad","angry","care","send","cancel","follow","following","friends","add friend","message","most relevant","newest","all comments","view replies","write a comment","write a reply","top fan","see all","view all","author","admin","moderator","report","view profile","join","see who reacted to this"]);

  // Turn a Facebook link into a person, or null. Handles profiles, vanity URLs,
  // and group member links (/groups/<id>/user/<id> → that person).
  function personFromAnchor(a) {
    const href = a.href || "";
    if (!/facebook\.com\//.test(href)) return null;
    let fbId, profileUrl;
    const gm = href.match(/\/groups\/[^/]+\/user\/(\d+)/); // group member link
    if (gm) { fbId = gm[1]; profileUrl = `https://www.facebook.com/profile.php?id=${fbId}`; }
    else {
      // not a person if it points at a post/photo/group page/etc
      if (/\/(posts|photo|photos|videos|groups|watch|events|reel|reels|story|permalink|media|stories|marketplace|l\.php|sharer)\b/.test(href)) return null;
      if (/\/messages\//.test(href)) return null;
      const idM = href.match(/\/profile\.php\?id=(\d+)/);
      if (idM) { fbId = idM[1]; profileUrl = `https://www.facebook.com/profile.php?id=${fbId}`; }
      else {
        const vM = href.match(/facebook\.com\/([a-zA-Z][a-zA-Z0-9.]{1,50})(?:[\/?#]|$)/);
        if (!vM || RESERVED.test(vM[1])) return null;
        fbId = vM[1]; profileUrl = `https://www.facebook.com/${vM[1]}`;
      }
    }
    const name = (a.textContent || "").trim();
    const low = name.toLowerCase();
    if (!name || name.length < 2 || name.length > 50) return null;
    if (SKIP_TEXT.has(low)) return null;
    if (/^\d+\s*[hmdwy]?$/.test(low) || /^\d+\s*(hour|min|day|week|month|year)/i.test(name)) return null; // timestamps
    if (!/^[a-zA-ZÀ-ɏ]/.test(name)) return null; // must start with a letter
    return { fbId, name, profileUrl };
  }

  // Find a person's avatar near a link (their row/comment): a small square
  // scontent/fbcdn image (Facebook renders avatars as <svg><image> too).
  function avatarNear(el) {
    // The person's photo can sit ~8 levels above their name link (the avatar is
    // a separate branch that only shares an ancestor high up), so walk up to 12.
    // Require a real "scontent" photo (Facebook serves emoji from static.xx —
    // those must be excluded) and prefer the t39.30808-1 profile-photo path.
    let node = el;
    for (let i = 0; i < 12 && node; i++) {
      let first = null;
      for (const img of (node.querySelectorAll ? node.querySelectorAll("image, img") : [])) {
        const src = imgSrc(img);
        if (!/scontent/.test(src)) continue; // real photo, not an emoji/icon
        const r = img.getBoundingClientRect();
        if (r.width >= 20 && r.width <= 80 && Math.abs(r.width - r.height) <= 12) {
          if (/t39\.30808-1/.test(src)) return src; // a real profile photo — best
          if (!first) first = src;
        }
      }
      if (first) return first; // lowest level with a photo = this person's avatar
      node = node.parentElement;
    }
    return null;
  }

  // Drop a "+ CRM" pill right after a person's name link. Caller checks the
  // anchor.dataset.mycrmPill guard first, so this only fires once per link.
  function injectPill(anchor, person) {
    anchor.dataset.mycrmPill = "1";
    const btn = document.createElement("button");
    btn.className = "mycrm-feed-btn";
    btn.textContent = "+ CRM";
    btn.title = "Save " + person.name + " (" + person.source + ") to your CRM";
    btn.style.cssText = "margin-left:6px;vertical-align:middle;background:" + BUTTON_COLOR +
      ";color:#fff;border:none;border-radius:6px;padding:2px 8px;font:600 11px system-ui,sans-serif;cursor:pointer;display:inline-block";
    btn.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); saveFeedLead(person, btn); });
    try { anchor.insertAdjacentElement("afterend", btn); } catch { /* link detached */ }
  }

  // The author's avatar is the first small (~36-44px), square CDN image in the
  // post header — Facebook renders it as an <svg><image> (so we check both tags).
  function getFeedAvatar(post) {
    let best = null;
    for (const el of post.querySelectorAll("image, img")) {
      const src = imgSrc(el);
      if (!/scontent/.test(src)) continue; // real photo, not an emoji/icon
      const r = el.getBoundingClientRect();
      if (r.width >= 28 && r.width <= 80 && Math.abs(r.width - r.height) <= 10) {
        if (/t39\.30808-1/.test(src)) return src; // real profile photo — best
        if (!best) best = src;
      }
    }
    return best;
  }

  // Find the first person-link in a container; returns {person, anchor} or null.
  function firstPersonIn(root) {
    for (const a of root.querySelectorAll("a[href]")) {
      const p = personFromAnchor(a);
      if (p) return { person: p, anchor: a };
    }
    return null;
  }

  // (a) FEED & GROUP POSTS — the author of each post (marked by aria-posinset).
  function injectFeedButtons() {
    for (const post of document.querySelectorAll("[aria-posinset]")) {
      const hit = firstPersonIn(post);
      if (!hit || hit.anchor.dataset.mycrmPill) continue;
      hit.person.source = "feed";
      hit.person.profilePic = getFeedAvatar(post);
      injectPill(hit.anchor, hit.person);
    }
  }

  // (b) COMMENTS — each commenter. Comments are nested [role="article"] blocks;
  // the first person-link in each is the commenter (the post author lives on the
  // aria-posinset element, handled above, so we skip those).
  function injectCommentButtons() {
    for (const art of document.querySelectorAll('[role="article"]')) {
      if (art.hasAttribute("aria-posinset")) continue; // that's a post, not a comment
      const hit = firstPersonIn(art);
      if (!hit || hit.anchor.dataset.mycrmPill) continue;
      hit.person.source = "comment";
      hit.person.profilePic = avatarNear(hit.anchor);
      injectPill(hit.anchor, hit.person);
    }
  }

  // (c) REACTIONS / LIKES / MEMBERS — everyone listed in an open dialog (the
  // "See who reacted" / group members popups). One pill per person row.
  function injectDialogButtons() {
    for (const dialog of document.querySelectorAll('[role="dialog"]')) {
      if (dialog.offsetHeight < 200) continue;
      // skip the post/comment composer dialog (it has a text editor)
      if (dialog.querySelector('[contenteditable="true"], [data-lexical-editor]')) continue;
      for (const a of dialog.querySelectorAll("a[href]")) {
        if (a.dataset.mycrmPill) continue;
        const p = personFromAnchor(a);
        if (!p) continue;
        p.source = "reactions";
        p.profilePic = avatarNear(a);
        injectPill(a, p);
      }
    }
  }

  async function saveFeedLead(person, btn) {
    btn.textContent = "…"; btn.disabled = true;
    try {
      const res = await fetch(API_URL + "/leads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(person),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      btn.textContent = "✓ Saved"; btn.style.background = "#16a34a";
      log("saved (" + (person.source || "crm") + "):", person.name);
      if (document.getElementById("mycrm-panel")?.style.display === "block") loadLeads();
    } catch (err) {
      btn.textContent = "✗"; btn.disabled = false;
      log("feed save failed:", err.message, "— check API_URL / CORS");
    }
  }

  // ---------- SPA loop ----------
  // Facebook loads content as you scroll and opens dialogs on demand, so we
  // re-scan every 1.5s. Every injector is idempotent (a pill is only added once
  // per link), so re-scanning is cheap and safe.
  function scanAll() {
    injectToggleAndPanel();
    injectSaveButton();
    injectFeedButtons();    // (a) post authors (feed + groups)
    injectCommentButtons(); // (b) commenters
    injectDialogButtons();  // (c) reactions / likes / members
  }
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      document.getElementById("mycrm-btn")?.remove();
      log("navigated ->", location.href);
    }
    scanAll();
  }, 1500);
  scanAll();
})();
