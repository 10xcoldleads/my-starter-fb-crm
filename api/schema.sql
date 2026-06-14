-- Your CRM's only table. One row per saved lead.
-- fb_id is UNIQUE so saving the same person twice updates them instead of
-- creating a duplicate.

CREATE TABLE IF NOT EXISTS leads (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  fb_id       TEXT NOT NULL UNIQUE,   -- Facebook id or username
  name        TEXT NOT NULL,
  profile_url TEXT,
  profile_pic TEXT,
  source      TEXT DEFAULT 'facebook',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at);
