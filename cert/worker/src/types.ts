export interface Env {
  DB: D1Database;
  EXAM_ROOM: DurableObjectNamespace;
  REST_EVERY?: string;
  REST_MS?: string;
  PAPER_SIZE: string;
  PASS_ABOVE_PERCENT: string;
  TAB_GRACE_MS: string;
  DISCONNECT_GRACE_MS: string;
  TIMER_SCALE: string;
  ALLOWED_ORIGINS: string;
  MIN_AGE: string;
  RETENTION_DAYS: string;
  // Secrets. Optional so the exam still works before they are set.
  ADMIN_TOKEN?: string;
  SIGNING_KEY?: string;      // Ed25519 private key as JWK JSON (signs certificates)
  VAULT_PUBLIC_KEY?: string; // RSA-OAEP public key as JWK JSON (browsers encrypt identity files to it)
}

/** One question as stored inside an exam room. The answer key (correctIndex) never leaves the server. */
export interface PaperQuestion {
  id: string;
  stem: string;
  code: string | null;
  options: string[];
  correctIndex: number;
  timerMs: number;
}

export interface ExamEvent {
  at: number;
  kind: string; // tab_hidden, tab_visible, reconnect, disconnect, timeout, started, finished
  q?: number;   // question number it happened on (1-based)
  detail?: string | number;
}

export type Status = "ready" | "running" | "passed" | "failed";

export interface Meta {
  id: string;
  course: string;
  total: number;
  index: number;
  status: Status;
  createdAt: number;
  startedAt: number | null;
  servedAt: number;
  deadline: number;
  score: number;
  tab: { hiddenAt: number | null; strikes: number };
  disconnectedAt: number | null;
  breakUntil?: number | null;
  events: ExamEvent[];
  failReason?: string;
  finishedAt?: number;
  dbWritten: boolean;
}

export interface AnswerRec {
  id: string;
  chosen: number; // -1 means no answer in time
  text: string | null;
  correct: boolean;
  ms: number;
}

export interface ResultPayload {
  status: "passed" | "failed";
  score: number;
  total: number;
  percent: number;
  reason?: string;
}
