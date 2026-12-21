import { DurableObject } from "cloudflare:workers";
import type { AnswerRec, Env, ExamEvent, Meta, PaperQuestion, ResultPayload } from "./types";
import { intVar, json } from "./util";

/**
 * One ExamRoom is one exam attempt. It keeps the paper and the answer key, serves one question at a time,
 * runs the question timers with a Durable Object alarm (so they keep running even if the browser vanishes),
 * and decides pass or fail. The browser is never trusted for time, score or order.
 *
 * Uses the hibernation WebSocket API, so an idle room costs nothing. Nothing is kept in memory between
 * events: everything is read from and written to storage.
 */

const READY_TTL_MS = 30 * 60 * 1000;          // an attempt that is never started is deleted after this
const KEEP_AFTER_FINISH_MS = 24 * 60 * 60 * 1000;
const RETRY_WRITE_MS = 60 * 1000;
const LATENCY_MS = 1500;                      // how late an answer may arrive and still be counted
const MAX_EVENTS = 200;

const pad = (n: number) => String(n).padStart(4, "0");
const qKey = (i: number) => `q:${pad(i)}`;
const aKey = (i: number) => `a:${pad(i)}`;

export class ExamRoom extends DurableObject<Env> {
  // ---------- small helpers ----------
  private get tabGraceMs() { return intVar(this.env.TAB_GRACE_MS, 4000); }
  private get disconnectGraceMs() { return intVar(this.env.DISCONNECT_GRACE_MS, 12000); }
  private get restEvery() { return intVar(this.env.REST_EVERY, 50); }
  private get restMs() { return intVar(this.env.REST_MS, 60000); }
  private get passAbove() { return intVar(this.env.PASS_ABOVE_PERCENT, 80); }

  private getMeta() { return this.ctx.storage.get<Meta>("meta"); }
  private saveMeta(m: Meta) { return this.ctx.storage.put("meta", m); }
  private getQuestion(i: number) { return this.ctx.storage.get<PaperQuestion>(qKey(i)); }

  private log(m: Meta, kind: string, detail?: string | number) {
    const e: ExamEvent = { at: Date.now(), kind, q: m.status === "running" ? m.index + 1 : undefined, detail };
    if (m.events.length < MAX_EVENTS) m.events.push(e);
  }

  private send(ws: WebSocket, data: unknown) {
    try { ws.send(JSON.stringify(data)); } catch { /* socket already gone */ }
  }
  private broadcast(data: unknown) {
    for (const ws of this.ctx.getWebSockets()) this.send(ws, data);
  }

  private resultOf(m: Meta): ResultPayload {
    return {
      status: m.status === "passed" ? "passed" : "failed",
      score: m.score,
      total: m.total,
      percent: Math.round((m.score * 1000) / m.total) / 10,
      reason: m.failReason,
    };
  }

  /** Sets the one alarm to whichever deadline comes first. */
  private async reschedule(m: Meta) {
    if (m.status !== "running") return;
    // Nothing but the end of the break counts while resting.
    if (m.breakUntil) { await this.ctx.storage.setAlarm(m.breakUntil); return; }
    const times = [m.deadline];
    if (m.tab.hiddenAt !== null) times.push(m.tab.hiddenAt + this.tabGraceMs);
    if (m.disconnectedAt !== null) times.push(m.disconnectedAt + this.disconnectGraceMs);
    await this.ctx.storage.setAlarm(Math.min(...times));
  }

  // ---------- HTTP entry points (called by the Worker) ----------
  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === "/init" && request.method === "POST") return this.init(request);
    if (path === "/ws") return this.openSocket(request);
    if (path === "/status") return this.status();
    return new Response("Not found", { status: 404 });
  }

  private async init(request: Request): Promise<Response> {
    const body = await request.json<{ id: string; course: string; questions: PaperQuestion[] }>();
    if (await this.getMeta()) return new Response("exists", { status: 409 });

    // Storage accepts at most 128 keys per call.
    for (let i = 0; i < body.questions.length; i += 100) {
      const chunk: Record<string, PaperQuestion> = {};
      body.questions.slice(i, i + 100).forEach((q, j) => { chunk[qKey(i + j)] = q; });
      await this.ctx.storage.put(chunk);
    }
    const now = Date.now();
    const meta: Meta = {
      id: body.id, course: body.course, total: body.questions.length, index: 0, status: "ready",
      createdAt: now, startedAt: null, servedAt: 0, deadline: 0, score: 0,
      tab: { hiddenAt: null, strikes: 0 }, disconnectedAt: null, events: [], dbWritten: false,
    };
    await this.saveMeta(meta);
    await this.ctx.storage.setAlarm(now + READY_TTL_MS);
    return json({ ok: true });
  }

  private async status(): Promise<Response> {
    const m = await this.getMeta();
    if (!m) return json({ error: "not_found" }, 404);
    if (m.status === "passed" || m.status === "failed") return json(this.resultOf(m));
    return json({ status: m.status });
  }

  private async openSocket(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
    const m = await this.getMeta();
    if (!m) return new Response("No such attempt", { status: 404 });

    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];

    // One live connection at a time: a newer one replaces the older.
    for (const old of this.ctx.getWebSockets()) {
      try { old.close(4001, "Opened somewhere else"); } catch { /* already closed */ }
    }
    this.ctx.acceptWebSocket(server);

    const now = Date.now();
    if (m.status === "running") {
      if (m.disconnectedAt !== null) this.log(m, "reconnect", now - m.disconnectedAt);
      m.disconnectedAt = null;
      await this.saveMeta(m);
      await this.reschedule(m);
    }

    this.send(server, { t: "hello", status: m.status, total: m.total, serverNow: now });
    if (m.status === "running") {
      if (m.breakUntil) this.send(server, this.breakMessage(m));
      else await this.sendQuestion(m, server);
    }
    if (m.status === "passed" || m.status === "failed") {
      this.send(server, { t: "result", ...this.resultOf(m) });
      server.close(1000, "finished");
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---------- WebSocket events ----------
  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string" || message.length > 2000) return;
    let msg: { t?: string; q?: number; choice?: number; kind?: string };
    try { msg = JSON.parse(message); } catch { return; }

    if (msg.t === "ping") { this.send(ws, { t: "pong", serverNow: Date.now() }); return; }

    const m = await this.getMeta();
    if (!m) return;
    const now = Date.now();

    if (msg.t === "start" && m.status === "ready") {
      m.status = "running";
      m.startedAt = now;
      this.log(m, "started");
      await this.serve(m, 0, now);
      return;
    }
    if (m.status !== "running" || m.breakUntil) return;

    if (msg.t === "answer") {
      if (msg.q !== m.index || !Number.isInteger(msg.choice)) return;
      const q = await this.getQuestion(m.index);
      if (!q || msg.choice! < 0 || msg.choice! >= q.options.length) return;
      if (now > m.deadline + LATENCY_MS) { await this.timeoutCurrent(m, now); return; }
      await this.record(m, q, msg.choice!, now);
      await this.advance(m, now);
      return;
    }

    if (msg.t === "event") {
      if (msg.kind === "tab_hidden" && m.tab.hiddenAt === null) {
        m.tab.hiddenAt = now;
        this.log(m, "tab_hidden");
        await this.saveMeta(m);
        await this.reschedule(m);
      } else if (msg.kind === "tab_visible" && m.tab.hiddenAt !== null) {
        const away = now - m.tab.hiddenAt;
        m.tab.hiddenAt = null;
        m.tab.strikes += 1;
        this.log(m, "tab_visible", away);
        if (away >= this.tabGraceMs) { await this.finish(m, "left_tab", now); return; }
        if (m.tab.strikes >= 2) { await this.finish(m, "left_tab_twice", now); return; }
        await this.saveMeta(m);
        await this.reschedule(m);
        this.send(ws, { t: "warning", kind: "tab", message: "You left the exam tab. Do it again and the exam ends." });
      }
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> { await this.onDisconnect(ws); }
  async webSocketError(ws: WebSocket): Promise<void> { await this.onDisconnect(ws); }

  private async onDisconnect(ws: WebSocket) {
    const stillOpen = this.ctx.getWebSockets().filter((w) => w !== ws && w.readyState === WebSocket.READY_STATE_OPEN);
    if (stillOpen.length > 0) return;
    const m = await this.getMeta();
    if (!m || m.status !== "running" || m.disconnectedAt !== null) return;
    m.disconnectedAt = Date.now();
    this.log(m, "disconnect");
    await this.saveMeta(m);
    await this.reschedule(m);
  }

  // ---------- the exam itself ----------
  private async serve(m: Meta, index: number, now: number) {
    const q = await this.getQuestion(index);
    if (!q) { await this.finish(m, "completed", now); return; }
    m.index = index;
    m.servedAt = now;
    m.deadline = now + q.timerMs;
    await this.saveMeta(m);
    await this.reschedule(m);
    await this.sendQuestion(m);
  }

  /** The browser gets the question, its options and how long is left. Never the answer. */
  private async sendQuestion(m: Meta, target?: WebSocket) {
    const q = await this.getQuestion(m.index);
    if (!q) return;
    const now = Date.now();
    const payload = {
      t: "question", n: m.index + 1, total: m.total, stem: q.stem, code: q.code, options: q.options,
      timerMs: q.timerMs, remainingMs: Math.max(0, m.deadline - now), serverNow: now,
    };
    if (target) this.send(target, payload); else this.broadcast(payload);
  }

  private async record(m: Meta, q: PaperQuestion, choice: number, now: number) {
    const correct = choice === q.correctIndex;
    const rec: AnswerRec = { id: q.id, chosen: choice, text: choice >= 0 ? q.options[choice] : null, correct, ms: now - m.servedAt };
    await this.ctx.storage.put(aKey(m.index), rec);
    if (correct) m.score += 1;
  }

  private async timeoutCurrent(m: Meta, now: number) {
    const q = await this.getQuestion(m.index);
    if (q) await this.record(m, q, -1, now);
    this.log(m, "timeout");
    await this.advance(m, now);
  }

  private async advance(m: Meta, now: number) {
    if (m.index + 1 >= m.total) await this.finish(m, "completed", now);
    else if (this.restEvery > 0 && (m.index + 1) % this.restEvery === 0) await this.rest(m, now);
    else await this.serve(m, m.index + 1, now);
  }

  private breakMessage(m: Meta) {
    return { t: "break", done: m.index, total: m.total, remainingMs: Math.max(0, (m.breakUntil ?? 0) - Date.now()) };
  }

  /** The rest period. The server times it; leaving the tab or dropping offline is allowed during it. */
  private async rest(m: Meta, now: number) {
    m.index += 1;
    m.breakUntil = now + this.restMs;
    m.tab.hiddenAt = null;
    this.log(m, "break");
    await this.saveMeta(m);
    await this.reschedule(m);
    this.broadcast(this.breakMessage(m));
  }

  /** Ends the attempt. Unanswered questions simply score nothing. */
  private async finish(m: Meta, reason: string, now: number) {
    const passed = reason === "completed" && m.score * 100 > m.total * this.passAbove;
    m.status = passed ? "passed" : "failed";
    m.failReason = passed ? undefined : reason === "completed" ? "score_too_low" : reason;
    m.finishedAt = now;
    this.log(m, "finished", reason);
    await this.saveMeta(m);
    await this.writeResult(m);

    this.broadcast({ t: "result", ...this.resultOf(m) });
    for (const ws of this.ctx.getWebSockets()) { try { ws.close(1000, "finished"); } catch { /* gone */ } }
    await this.ctx.storage.setAlarm(now + (m.dbWritten ? KEEP_AFTER_FINISH_MS : RETRY_WRITE_MS));
  }

  /** One D1 write per attempt, at the end. Keeps the free plan's daily write limit for real exams. */
  private async writeResult(m: Meta) {
    if (m.dbWritten) return;
    try {
      const list = await this.ctx.storage.list<AnswerRec>({ prefix: "a:" });
      const answers = [...list.values()];
      await this.env.DB.prepare(
        `INSERT OR REPLACE INTO attempts
           (id, course, started_at, finished_at, total, score, result, fail_reason, events, answers, review_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        m.id, m.course, m.startedAt ?? m.createdAt, m.finishedAt ?? Date.now(), m.total, m.score,
        m.status === "passed" ? "pass" : "fail", m.failReason ?? null,
        JSON.stringify(m.events), JSON.stringify(answers),
        m.events.some((e) => e.kind === "tab_hidden" || e.kind === "disconnect") ? "flagged" : "clean",
      ).run();
      m.dbWritten = true;
      await this.saveMeta(m);
    } catch (err) {
      console.error("attempt write failed", err);
    }
  }

  // ---------- timers ----------
  async alarm(): Promise<void> {
    const m = await this.getMeta();
    if (!m) return;
    const now = Date.now();

    if (m.status === "ready") {
      if (now - m.createdAt >= READY_TTL_MS) await this.ctx.storage.deleteAll();
      else await this.ctx.storage.setAlarm(m.createdAt + READY_TTL_MS);
      return;
    }

    if (m.status === "running" && m.breakUntil) {
      if (now < m.breakUntil) { await this.reschedule(m); return; }
      m.breakUntil = null;
      if (m.disconnectedAt !== null) m.disconnectedAt = now; // the grace period starts when the break ends
      await this.serve(m, m.index, now);
      return;
    }

    if (m.status === "running") {
      if (m.tab.hiddenAt !== null && now - m.tab.hiddenAt >= this.tabGraceMs) { await this.finish(m, "left_tab", now); return; }
      if (m.disconnectedAt !== null && now - m.disconnectedAt >= this.disconnectGraceMs) { await this.finish(m, "disconnected", now); return; }
      if (now >= m.deadline) { await this.timeoutCurrent(m, now); return; }
      await this.reschedule(m);
      return;
    }

    // Finished: make sure D1 has it, then clean up after a day.
    if (!m.dbWritten) {
      await this.writeResult(m);
      if (!m.dbWritten) { await this.ctx.storage.setAlarm(now + RETRY_WRITE_MS); return; }
    }
    const cleanupAt = (m.finishedAt ?? now) + KEEP_AFTER_FINISH_MS;
    if (now >= cleanupAt) await this.ctx.storage.deleteAll();
    else await this.ctx.storage.setAlarm(cleanupAt);
  }
}
