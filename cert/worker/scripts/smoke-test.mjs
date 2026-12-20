// End-to-end test against a running Worker. Start it with test settings first:
//   npx wrangler dev --var TIMER_SCALE:0.1 --var PAPER_SIZE:5 --var TAB_GRACE_MS:1500 --var DISCONNECT_GRACE_MS:2000
// then: node scripts/smoke-test.mjs http://localhost:8787
import { readFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:8787";
const bank = JSON.parse(readFileSync(new URL("../bank/sample-bank.json", import.meta.url), "utf8"));
const lookup = (m) => bank.find((q) => q.stem === m.stem && (q.code ?? null) === (m.code ?? null) && q.correct && m.options.includes(q.correct));

let failures = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`); if (!ok) failures++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function create() {
  const r = await fetch(`${base}/api/attempts`, { method: "POST" });
  return r.json();
}

function connect(id) {
  const ws = new WebSocket(`${base.replace(/^http/, "ws")}/api/attempts/${id}/ws`);
  const queue = [];
  const raw = [];
  let wake = null;
  ws.onmessage = (e) => { raw.push(e.data); queue.push(JSON.parse(e.data)); wake?.(); };
  const opened = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const wait = async (pred, ms = 8000) => {
    const end = Date.now() + ms;
    for (;;) {
      const i = queue.findIndex(pred);
      if (i >= 0) return queue.splice(i, 1)[0];
      const left = end - Date.now();
      if (left <= 0) return null;
      await new Promise((r) => { wake = r; setTimeout(r, left); });
    }
  };
  return { ws, opened, wait, raw, send: (o) => ws.send(JSON.stringify(o)) };
}

async function play(pick) {
  const a = await create();
  const c = connect(a.attemptId);
  await c.opened;
  await c.wait((m) => m.t === "hello");
  c.send({ t: "start" });
  for (;;) {
    const m = await c.wait((x) => x.t === "question" || x.t === "result");
    if (!m) return { a, c, result: null };
    if (m.t === "result") return { a, c, result: m };
    const key = lookup(m);
    const correctIdx = m.options.indexOf(key.correct);
    c.send({ t: "answer", q: m.n - 1, choice: pick(correctIdx, m.options.length) });
  }
}

// 0. rules endpoint
{
  const cfg = await (await fetch(`${base}/api/config`)).json();
  check("config endpoint gives the rules", cfg.passAbovePercent === 80 && cfg.paperSize > 0 && cfg.tabGraceMs > 0, JSON.stringify(cfg));
}
// 1. perfect run
{
  const { a, c, result } = await play((ok) => ok);
  check("perfect run passes", result?.status === "passed" && result.score === a.total, JSON.stringify(result));
  check("answer key never sent", !c.raw.some((r) => r.includes("correctIndex") || r.includes('"correct"')));
  await sleep(300);
  const r = await (await fetch(`${base}/api/attempts/${a.attemptId}/result`)).json();
  check("result stored and readable", r.status === "passed" && r.score === a.total, JSON.stringify(r));
}
// 2. all wrong
{
  const { result } = await play((ok, n) => (ok + 1) % n);
  check("all wrong fails", result?.status === "failed" && result.score === 0 && result.reason === "score_too_low", JSON.stringify(result));
}
// 3. leaving the tab for longer than the grace
{
  const a = await create(); const c = connect(a.attemptId); await c.opened;
  await c.wait((m) => m.t === "hello"); c.send({ t: "start" }); await c.wait((m) => m.t === "question");
  c.send({ t: "event", kind: "tab_hidden" });
  const r = await c.wait((m) => m.t === "result", 6000);
  check("long tab leave fails (even if the browser never reports back)", r?.status === "failed" && r.reason === "left_tab", JSON.stringify(r));
}
// 4. two short tab leaves
{
  const a = await create(); const c = connect(a.attemptId); await c.opened;
  await c.wait((m) => m.t === "hello"); c.send({ t: "start" }); await c.wait((m) => m.t === "question");
  c.send({ t: "event", kind: "tab_hidden" }); await sleep(200); c.send({ t: "event", kind: "tab_visible" });
  const w = await c.wait((m) => m.t === "warning", 2000);
  check("first short tab leave gives a warning", !!w);
  c.send({ t: "event", kind: "tab_hidden" }); await sleep(200); c.send({ t: "event", kind: "tab_visible" });
  const r = await c.wait((m) => m.t === "result", 3000);
  check("second tab leave fails", r?.status === "failed" && r.reason === "left_tab_twice", JSON.stringify(r));
}
// 5. reconnect resumes the same question
{
  const a = await create(); let c = connect(a.attemptId); await c.opened;
  await c.wait((m) => m.t === "hello"); c.send({ t: "start" });
  const q1 = await c.wait((m) => m.t === "question");
  c.ws.close(); await sleep(300);
  c = connect(a.attemptId); await c.opened;
  const again = await c.wait((m) => m.t === "question");
  check("reconnect resends the same question", again?.n === 1 && again.stem === q1.stem && again.remainingMs <= q1.timerMs, `n=${again?.n}`);
}
// 6. dropping the connection for too long fails
{
  const a = await create(); const c = connect(a.attemptId); await c.opened;
  await c.wait((m) => m.t === "hello"); c.send({ t: "start" }); await c.wait((m) => m.t === "question");
  c.ws.close();
  let r;
  for (let i = 0; i < 12; i++) { await sleep(500); r = await (await fetch(`${base}/api/attempts/${a.attemptId}/result`)).json(); if (r.status === "failed") break; }
  check("long disconnect fails", r?.status === "failed" && r.reason === "disconnected", JSON.stringify(r));
}
// 7. timer moves on by itself
{
  const a = await create(); const c = connect(a.attemptId); await c.opened;
  await c.wait((m) => m.t === "hello"); c.send({ t: "start" });
  const q1 = await c.wait((m) => m.t === "question");
  const q2 = await c.wait((m) => m.t === "question", q1.timerMs + 4000);
  check("unanswered question times out and the next is served", q2?.n === 2, `timer ${q1.timerMs}ms`);
}
// 8. wrong question number or out-of-range choice is ignored
{
  const a = await create(); const c = connect(a.attemptId); await c.opened;
  await c.wait((m) => m.t === "hello"); c.send({ t: "start" }); const q1 = await c.wait((m) => m.t === "question");
  c.send({ t: "answer", q: 4, choice: 0 }); c.send({ t: "answer", q: 0, choice: 99 }); c.send({ t: "answer", q: 0, choice: "x" });
  const next = await c.wait((m) => m.t === "question", 700);
  check("invalid answers are ignored", next === null && q1.n === 1);
}

console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
