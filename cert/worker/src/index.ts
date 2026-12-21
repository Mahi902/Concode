import type { Env, PaperQuestion } from "./types";
import { floatVar, intVar, json, shuffle } from "./util";
import { handleAdmin, publicCertificate } from "./admin";
import { claimStatus, purgeExpired, submitIdentity, vaultKey } from "./identity";
import { publicKeyOf } from "./certs";

export { ExamRoom } from "./exam";

interface QuestionRow {
  id: string;
  stem: string;
  code: string | null;
  correct: string;
  distractors: string;
  timer_seconds: number;
}

/** Draws a random paper and shuffles every question's options. The answer key goes only to the exam room. */
async function buildPaper(env: Env): Promise<PaperQuestion[]> {
  const size = Math.max(1, intVar(env.PAPER_SIZE, 200));
  const scale = floatVar(env.TIMER_SCALE, 1);
  const { results } = await env.DB.prepare(
    "SELECT id, stem, code, correct, distractors, timer_seconds FROM questions WHERE active = 1 ORDER BY RANDOM() LIMIT ?",
  ).bind(size).all<QuestionRow>();

  return results.map((r) => {
    const options = shuffle([r.correct, ...(JSON.parse(r.distractors) as string[])]);
    return {
      id: r.id,
      stem: r.stem,
      code: r.code,
      options,
      correctIndex: options.indexOf(r.correct),
      timerMs: Math.round(r.timer_seconds * 1000 * scale),
    };
  });
}

const room = (env: Env, id: string) => env.EXAM_ROOM.get(env.EXAM_ROOM.idFromName(id));
const ATTEMPT_ID = /^[0-9a-f-]{36}$/;

function originAllowed(request: Request, env: Env): boolean {
  const origin = request.headers.get("Origin");
  if (!origin) return true; // not a browser page; the attempt id itself is the secret
  const own = new URL(request.url).origin;
  const extra = (env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return origin === own || extra.includes(origin);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health") return json({ ok: true });

    // Rules the exam page shows before an attempt starts.
    if (path === "/api/config") {
      const stock = await env.DB.prepare("SELECT COUNT(*) AS n FROM questions WHERE active = 1").first<{ n: number }>();
      return json({
        paperSize: Math.min(Math.max(1, intVar(env.PAPER_SIZE, 200)), stock?.n ?? 0),
        restEvery: intVar(env.REST_EVERY, 50),
        restMs: intVar(env.REST_MS, 60000),
        passAbovePercent: intVar(env.PASS_ABOVE_PERCENT, 80),
        tabGraceMs: intVar(env.TAB_GRACE_MS, 4000),
        disconnectGraceMs: intVar(env.DISCONNECT_GRACE_MS, 12000),
        minAge: intVar(env.MIN_AGE, 18),
        retentionDays: intVar(env.RETENTION_DAYS, 30),
        identityEnabled: vaultKey(env) !== null,
        certificatesEnabled: publicKeyOf(env) !== null,
      });
    }

    // The public key browsers use to seal identity files. Only the owner holds the matching private key.
    if (path === "/api/vault-key") {
      const k = vaultKey(env);
      return k ? json(k) : json({ error: "identity_not_configured" }, 503);
    }

    // Public certificate lookup.
    const cert = path.match(/^\/api\/certificates\/([A-Za-z0-9-]+)$/);
    if (cert && request.method === "GET") return publicCertificate(env, cert[1]);

    if (path.startsWith("/api/admin/")) return handleAdmin(request, env, path);

    // Start an attempt: draw the paper, hand it to a new exam room, return the attempt id.
    if (path === "/api/attempts" && request.method === "POST") {
      const paper = await buildPaper(env);
      if (paper.length === 0) return json({ error: "no_questions" }, 503);
      const id = crypto.randomUUID();
      const res = await room(env, id).fetch("https://room/init", {
        method: "POST",
        body: JSON.stringify({ id, course: "python", questions: paper }),
      });
      if (!res.ok) return json({ error: "could_not_start" }, 500);
      return json({
        attemptId: id,
        total: paper.length,
        passAbovePercent: intVar(env.PASS_ABOVE_PERCENT, 80),
        tabGraceMs: intVar(env.TAB_GRACE_MS, 4000),
      });
    }

    const m = path.match(/^\/api\/attempts\/([0-9a-f-]{36})\/(ws|result|claim)$/);
    if (m && ATTEMPT_ID.test(m[1])) {
      const [, id, what] = m;

      if (what === "ws") {
        if (request.headers.get("Upgrade") !== "websocket") return json({ error: "websocket_required" }, 426);
        if (!originAllowed(request, env)) return json({ error: "origin_not_allowed" }, 403);
        return room(env, id).fetch(new Request("https://room/ws", request));
      }

      if (what === "claim") {
        if (request.method === "POST") return submitIdentity(env, id, request);
        return claimStatus(env, id);
      }

      // Finished attempts are in D1; running ones are asked from the room.
      const row = await env.DB.prepare(
        "SELECT result, score, total, fail_reason FROM attempts WHERE id = ?",
      ).bind(id).first<{ result: string; score: number; total: number; fail_reason: string | null }>();
      if (row) {
        return json({
          status: row.result === "pass" ? "passed" : "failed",
          score: row.score,
          total: row.total,
          percent: Math.round((row.score * 1000) / row.total) / 10,
          reason: row.fail_reason ?? undefined,
        });
      }
      return room(env, id).fetch("https://room/status");
    }

    if (path.startsWith("/api/")) return json({ error: "not_found" }, 404);
    return new Response("Not found", { status: 404 });
  },

  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    await purgeExpired(env);
  },
} satisfies ExportedHandler<Env>;
