-- Telegram inbox for Deeper Mail (and any other site sharing the same bot).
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

-- Google Sign-In accounts and saved articles.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  google_sub TEXT NOT NULL UNIQUE,
  email TEXT,
  name TEXT,
  picture TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT,
  url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks (user_id, created_at DESC);
