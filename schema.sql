-- Korean Master – Cloudflare D1 schema
-- Run: npx wrangler d1 execute korean-learning-db --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS users (
  username         TEXT PRIMARY KEY,
  pin              TEXT NOT NULL,           -- password hash (see hashPassword in functions/_lib/auth.ts)
  streak           INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,                    -- YYYY-MM-DD
  xp               INTEGER NOT NULL DEFAULT 0,  -- no longer used
  daily_goal       INTEGER NOT NULL DEFAULT 50, -- no longer used
  activity         TEXT NOT NULL DEFAULT '[]', -- JSON array of active dates
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS progress (
  username   TEXT NOT NULL,
  unit_id    TEXT NOT NULL,
  completed  INTEGER NOT NULL DEFAULT 0,
  best_score INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (username, unit_id),
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_progress_username ON progress(username);

-- Spaced review of words: one JSON document per learner (see src/shared/reviews.ts)
CREATE TABLE IF NOT EXISTS reviews (
  username   TEXT PRIMARY KEY,
  data       TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

-- Saved words and questions: one JSON document per learner (see src/shared/collections.ts)
CREATE TABLE IF NOT EXISTS collections (
  username   TEXT PRIMARY KEY,
  data       TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

-- Wrong passwords in a row; the account is locked until locked_until (ms since 1970) after every 5th
CREATE TABLE IF NOT EXISTS login_failures (
  username     TEXT PRIMARY KEY,
  fails        INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0
);

-- Google sign-in: which account each Google account leads into (sub = Google's stable id).
-- An account made by Google sign-in is named "g:<sub>"; an account with an ID and password can be linked as well.
CREATE TABLE IF NOT EXISTS google_accounts (
  sub        TEXT PRIMARY KEY,
  username   TEXT NOT NULL UNIQUE,
  email      TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

-- Signed-in devices; only a SHA-256 hash of each session token is kept
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  username   TEXT NOT NULL,
  expires_at INTEGER NOT NULL,              -- ms since 1970
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_username ON sessions(username);
