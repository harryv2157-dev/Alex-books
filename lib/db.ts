import { Pool } from "pg";

declare global {
  // Reused across hot reloads in dev so we don't leak connections.
  var __pool: Pool | undefined;
  var __schemaReady: Promise<void> | undefined;
}

function pool(): Pool {
  if (!global.__pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    global.__pool = new Pool({
      connectionString: url,
      // Railway's internal network doesn't use SSL; public proxy URLs do.
      ssl: url.includes("railway.internal") || url.includes("localhost") ? false : { rejectUnauthorized: false },
    });
  }
  return global.__pool;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  email       TEXT UNIQUE NOT NULL,
  name        TEXT,
  image       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS books (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  author       TEXT,
  total_pages  INTEGER,
  cover_url    TEXT,
  cover_data   BYTEA,
  cover_type   TEXT,
  spine_color  TEXT,
  status       TEXT NOT NULL DEFAULT 'reading',
  rating       INTEGER,
  review       TEXT,
  synthesis    TEXT,
  started_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS books_user_idx ON books(user_id);
ALTER TABLE books ADD COLUMN IF NOT EXISTS back_data BYTEA;
ALTER TABLE books ADD COLUMN IF NOT EXISTS back_type TEXT;

CREATE TABLE IF NOT EXISTS reading_sessions (
  id          SERIAL PRIMARY KEY,
  book_id     INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  page        INTEGER NOT NULL,
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_book_idx ON reading_sessions(book_id);
ALTER TABLE reading_sessions ADD COLUMN IF NOT EXISTS minutes INTEGER;
ALTER TABLE books ADD COLUMN IF NOT EXISTS recap TEXT;
ALTER TABLE books ADD COLUMN IF NOT EXISTS recap_basis TEXT;

CREATE TABLE IF NOT EXISTS recommendations (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  items       JSONB NOT NULL,
  basis       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS buddy_reads (
  id           SERIAL PRIMARY KEY,
  code         TEXT UNIQUE NOT NULL,
  title        TEXT NOT NULL,
  author       TEXT,
  total_pages  INTEGER,
  cover_url    TEXT,
  created_by   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS buddy_members (
  buddy_id   INTEGER NOT NULL REFERENCES buddy_reads(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id    INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (buddy_id, user_id)
);

CREATE TABLE IF NOT EXISTS announcement_reads (
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key      TEXT NOT NULL,
  read_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);

CREATE TABLE IF NOT EXISTS year_reviews (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year        INTEGER NOT NULL,
  story       TEXT NOT NULL,
  highlights  JSONB NOT NULL,
  basis       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, year)
);

CREATE TABLE IF NOT EXISTS love_note (
  id          INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  message     TEXT NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  seen_at     TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS love_notes (
  id            SERIAL PRIMARY KEY,
  message       TEXT NOT NULL,
  show_install  BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  seen_at       TIMESTAMPTZ
);
INSERT INTO love_notes (message, show_install, created_at, seen_at)
  SELECT message, true, updated_at, CASE WHEN seen_at >= updated_at THEN seen_at END FROM love_note
  WHERE NOT EXISTS (SELECT 1 FROM love_notes);

-- NULL = never asked, true/false = their answer to "can Claude read your notes?"
ALTER TABLE users ADD COLUMN IF NOT EXISTS ai_consent BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_refresh_token TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_client_id TEXT; -- which app the token above belongs to
ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_sub TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS users_apple_sub ON users(apple_sub);

-- How they've dressed their shelf, which unlocked things they've already looked at, and the photo in their frame.
ALTER TABLE users ADD COLUMN IF NOT EXISTS shelf_style JSONB;
ALTER TABLE users ADD COLUMN IF NOT EXISTS shelf_seen TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS frame_data BYTEA;
ALTER TABLE users ADD COLUMN IF NOT EXISTS frame_type TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS frame_at TIMESTAMPTZ;

-- Set on the admin page: every earned decoration unlocked, and Claude switched off for one reader.
ALTER TABLE users ADD COLUMN IF NOT EXISTS unlock_all BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS ai_paused BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS announcements (
  id          SERIAL PRIMARY KEY,
  title       TEXT NOT NULL,
  intro       TEXT NOT NULL,
  items       JSONB NOT NULL DEFAULT '[]',
  live        BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_usage (
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day      DATE NOT NULL DEFAULT CURRENT_DATE,
  calls    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
-- Whole-app total, kept apart from users so deleting an account can't reset the day's spend.
CREATE TABLE IF NOT EXISTS ai_usage_total (
  day    DATE PRIMARY KEY DEFAULT CURRENT_DATE,
  calls  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS book_search_cache (
  q           TEXT PRIMARY KEY,
  results     JSONB NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Re-reads: each time round has its own read_no, and earlier finishes are remembered.
ALTER TABLE books ADD COLUMN IF NOT EXISTS read_no INTEGER NOT NULL DEFAULT 1;
ALTER TABLE books ADD COLUMN IF NOT EXISTS past_finishes TIMESTAMPTZ[] NOT NULL DEFAULT '{}';
ALTER TABLE reading_sessions ADD COLUMN IF NOT EXISTS read_no INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS highlights (
  id          SERIAL PRIMARY KEY,
  book_id     INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  page        INTEGER,
  location    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS highlights_unique ON highlights(book_id, md5(text));

CREATE TABLE IF NOT EXISTS reader_profiles (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  profile     JSONB NOT NULL,
  basis       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS thread_steps_done (
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  thread   TEXT NOT NULL,
  step     TEXT NOT NULL,
  done_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, step)
);

-- Practice: skills grown out of books, each with a short path of steps to try in real life.
CREATE TABLE IF NOT EXISTS skills (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id     INTEGER REFERENCES books(id) ON DELETE SET NULL,
  source      TEXT, -- the book's title, kept even if the book is removed
  name        TEXT NOT NULL,
  why         TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS skills_user ON skills(user_id);
CREATE TABLE IF NOT EXISTS skill_steps (
  id        SERIAL PRIMARY KEY,
  skill_id  INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  title     TEXT NOT NULL,
  how       TEXT NOT NULL,
  sign      TEXT,
  minutes   INTEGER,
  UNIQUE (skill_id, position)
);
CREATE TABLE IF NOT EXISTS practices (
  id          SERIAL PRIMARY KEY,
  step_id     INTEGER NOT NULL REFERENCES skill_steps(id) ON DELETE CASCADE,
  felt        INTEGER NOT NULL CHECK (felt BETWEEN 1 AND 3),
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS practices_step ON practices(step_id, created_at);
`;

function ready(): Promise<void> {
  if (!global.__schemaReady) {
    global.__schemaReady = pool()
      .query(SCHEMA)
      .then(() => undefined)
      .catch((err) => {
        global.__schemaReady = undefined;
        throw err;
      });
  }
  return global.__schemaReady;
}

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  const res = await pool().query(text, params);
  return res.rows as T[];
}
