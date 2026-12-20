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
