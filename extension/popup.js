// The popup is the "read" side of your CRM: it lists every lead you've saved.
// Paste the SAME Worker URL you used in content.js.
const API_URL = "https://YOUR-WORKER-URL.workers.dev";

const countEl = document.getElementById("count");
const listEl = document.getElementById("list");

async function load() {
  try {
    const res = await fetch(API_URL + "/leads");
    if (!res.ok) throw new Error("HTTP " + res.status);
    const { leads } = await res.json();

    countEl.textContent = `${leads.length} lead${leads.length === 1 ? "" : "s"} saved`;

    if (!leads.length) {
      listEl.innerHTML = `<div class="empty">No leads yet. Visit a Facebook profile and click your button.</div>`;
      return;
    }

    // Every value below is escaped because a Facebook name/photo URL is
    // attacker-controlled text — never trust it raw inside HTML.
    listEl.innerHTML = leads.map((l) => `
      <li>
        <img src="${escapeHtml(safeUrl(l.profile_pic))}" alt="" />
        <div>
          <div class="name">${escapeHtml(l.name)}</div>
          <a href="${escapeHtml(safeUrl(l.profile_url) || "#")}" target="_blank" rel="noopener">Open profile →</a>
        </div>
      </li>`).join("");
    // Extension pages block inline onerror too — hide broken avatars via a listener.
    listEl.querySelectorAll("img").forEach((img) =>
      img.addEventListener("error", () => { img.style.visibility = "hidden"; }));
  } catch (err) {
    countEl.textContent = "Couldn't reach your API. Is the URL correct?";
    console.error("[MyCRM popup]", err);
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

// Only allow http(s) URLs — escaping alone does NOT stop a `javascript:` href.
function safeUrl(u) {
  try { const x = new URL(u); return (x.protocol === "https:" || x.protocol === "http:") ? x.href : ""; }
  catch { return ""; }
}

load();
