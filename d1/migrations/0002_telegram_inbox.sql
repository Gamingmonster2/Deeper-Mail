-- Adds the Telegram inbox table and indexes used by functions/api/_lib/engine.mjs.
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  site_id TEXT NOT NULL,
  site_name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('contact', 'feedback', 'comment')),
  name TEXT,
  email TEXT,
  message TEXT NOT NULL,
  page TEXT,
  ip TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  telegram_sent INTEGER NOT NULL DEFAULT 0,
  telegram_error TEXT
);

CREATE INDEX IF NOT EXISTS idx_messages_site_created ON messages (site_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_ip_created ON messages (ip, kind, created_at DESC);
