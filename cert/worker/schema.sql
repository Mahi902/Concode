-- Question bank. Lives only in D1, never in the repo or the app bundle (the real 4,000 are uploaded privately).
CREATE TABLE IF NOT EXISTS questions (
  id            TEXT PRIMARY KEY,
  topic         TEXT NOT NULL,
  difficulty    INTEGER NOT NULL DEFAULT 2,       -- 1 easy, 2 medium, 3 hard
  qtype         TEXT NOT NULL DEFAULT 'concept',  -- concept | output | gapfill
  stem          TEXT NOT NULL,
  code          TEXT,
  correct       TEXT NOT NULL,
  distractors   TEXT NOT NULL,                    -- JSON array of wrong options
  timer_seconds INTEGER NOT NULL DEFAULT 30,
  active        INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_questions_active ON questions(active);

-- One row per finished attempt, written once at the end (saves free-plan writes).
CREATE TABLE IF NOT EXISTS attempts (
  id            TEXT PRIMARY KEY,
  course        TEXT NOT NULL,
  started_at    INTEGER NOT NULL,
  finished_at   INTEGER NOT NULL,
  total         INTEGER NOT NULL,
  score         INTEGER NOT NULL,
  result        TEXT NOT NULL,                    -- pass | fail
  fail_reason   TEXT,
  events        TEXT NOT NULL DEFAULT '[]',       -- JSON: tab, disconnect and camera events
  answers       TEXT NOT NULL DEFAULT '[]',       -- JSON: question id, chosen text, correct, ms taken
  review_status TEXT NOT NULL DEFAULT 'clean'     -- clean | flagged | cleared | upheld
);

-- Identity check. The server only ever stores ENCRYPTED blobs (encrypted in the learner's browser with a public key;
-- only the owner's private key can open them). These tables hold opaque text plus review status.
CREATE TABLE IF NOT EXISTS identity_records (
  attempt_id     TEXT PRIMARY KEY,
  status         TEXT NOT NULL DEFAULT 'pending',   -- pending | approved | rejected
  submitted_at   INTEGER NOT NULL,
  reviewed_at    INTEGER,
  reject_reason  TEXT,
  certificate_id TEXT,
  purged_at      INTEGER                            -- set when the encrypted files were deleted
);
-- Encrypted files are split in chunks so every database write stays small.
CREATE TABLE IF NOT EXISTS identity_chunks (
  attempt_id TEXT NOT NULL,
  kind       TEXT NOT NULL,                         -- pii | id | selfie
  seq        INTEGER NOT NULL,
  data       TEXT NOT NULL,
  PRIMARY KEY (attempt_id, kind, seq)
);

-- Issued certificates. The payload is the exact text that was signed.
CREATE TABLE IF NOT EXISTS certificates (
  id             TEXT PRIMARY KEY,
  attempt_id     TEXT NOT NULL UNIQUE,
  course         TEXT NOT NULL,
  holder_name    TEXT NOT NULL,
  issued_at      INTEGER NOT NULL,
  payload        TEXT NOT NULL,
  signature      TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'valid',     -- valid | revoked
  revoked_at     INTEGER,
  revoked_reason TEXT
);
