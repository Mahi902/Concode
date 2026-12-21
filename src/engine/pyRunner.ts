import { useSyncExternalStore } from "react";

/** Talks to public/py-worker.js, which runs Python in the background. */
export interface PyError {
  type: string; // e.g. NameError
  message: string; // full Python traceback
  line: number | null; // the line of your code where it went wrong
  last: string; // the final line of the traceback, e.g. "NameError: name 'x' is not defined"
}
export interface RunResult {
  error?: PyError;
  stopped?: boolean;
  /** The program asked input() for a line that has not been typed yet. */
  needInput?: boolean;
  ms: number;
}
export type ChunkKind = "out" | "err" | "in";
export type OnChunk = (kind: ChunkKind, text: string) => void;
/** Called when the running program is paused at input() and wants a line (only where Python can pause for real). */
export type Files = Record<string, string>;
export type OnAsk = () => void;
export type OnPicture = (url: string) => void;

interface Snap {
  boot: "idle" | "loading" | "ready" | "failed";
  busy: boolean;
  failure: string;
}

const TIME_LIMIT_MS = 30_000;

let snap: Snap = { boot: "idle", busy: false, failure: "" };
const listeners = new Set<() => void>();
const set = (patch: Partial<Snap>) => {
  snap = { ...snap, ...patch };
  listeners.forEach((l) => l());
};

let worker: Worker | null = null;
let seq = 0;
let job: { id: number; start: number; onChunk: OnChunk; onAsk?: OnAsk; onPicture?: OnPicture; onFiles?: (f: Files) => void; resolve: (r: RunResult) => void; timer: ReturnType<typeof setTimeout> | null } | null = null;

export function parseError(type: string, message: string): PyError {
  const frames = [...message.matchAll(/File "<exec>", line (\d+)/g)];
  const lines = message.trim().split("\n");
  return {
    type,
    message,
    line: frames.length ? Number(frames[frames.length - 1][1]) : null,
    last: lines[lines.length - 1] ?? type,
  };
}

function finish(result: Omit<RunResult, "ms">) {
  if (!job) return;
  if (job.timer) clearTimeout(job.timer);
  const { resolve, start } = job;
  job = null;
  set({ busy: false });
  resolve({ ...result, ms: Date.now() - start });
}

function spawn() {
  worker?.terminate();
  set({ boot: "loading", failure: "" });
  const w = new Worker("./py-worker.js", { type: "module" });
  worker = w;
  w.onmessage = (ev: MessageEvent) => {
    if (w !== worker) return;
    const m = ev.data;
    if (m.type === "ready") set({ boot: "ready" });
    else if (m.type === "fatal") {
      set({ boot: "failed", failure: m.message });
      finish({ error: { type: "BootError", message: m.message, line: null, last: m.message } });
    } else if (m.type === "out") job?.onChunk(m.kind, m.text);
    else if (m.type === "picture") job?.onPicture?.(m.url);
    else if (m.type === "files") job?.onFiles?.(m.files);
    else if (m.type === "ask" && job && m.id === job.id) {
      // Waiting for a person is not the program running too long, so the time limit pauses.
      if (job.timer) clearTimeout(job.timer);
      job.timer = null;
      job.onAsk?.();
    }
    else if (m.type === "done" && job && m.id === job.id) {
      finish(m.needInput ? { needInput: true } : m.error ? { error: parseError(m.error.type, m.error.message) } : {});
    }
  };
  w.onerror = (e) => {
    if (w !== worker) return;
    set({ boot: "failed", failure: e.message || "The Python worker could not start." });
    finish({ error: { type: "BootError", message: e.message, line: null, last: e.message || "BootError" } });
  };
}

/** Starts loading Python in the background so the first Run is quick. */
export function warmUp() {
  if (!worker || snap.boot === "failed") spawn();
}

/** Runs the program with the answers typed so far. If it wants one more, the result has needInput set. */
export function runCode(code: string, answers: string[], seed: number, onChunk: OnChunk, onAsk?: OnAsk, onPicture?: OnPicture, files: Files = {}, onFiles?: (f: Files) => void): Promise<RunResult> {
  if (!worker || snap.boot === "failed") spawn();
  return new Promise((resolve) => {
    const id = ++seq;
    const timer = startTimer(id, onChunk);
    job = { id, start: Date.now(), onChunk, onAsk, onPicture, onFiles, resolve, timer };
    set({ busy: true });
    worker!.postMessage({ type: "run", id, code, answers, seed, files });
  });
}

function startTimer(id: number, onChunk: OnChunk) {
  return setTimeout(() => {
    // Stop a program that has been running for too long (usually a loop that never ends).
    if (job?.id !== id) return;
    onChunk("err", "\n");
    stopRun(true);
  }, TIME_LIMIT_MS);
}

/** Gives the typed line to a program that is paused at input(). The worker shows it in the output itself. */
export function sendAnswer(text: string) {
  if (!job || !worker) return;
  job.timer = startTimer(job.id, job.onChunk);
  worker.postMessage({ type: "answer", id: job.id, text });
}

/** Stops the running program. Python restarts in the background (about a second or two). */
export function stopRun(timedOut = false) {
  if (!job) return;
  const message = timedOut ? "Timeout" : "";
  finish(timedOut ? { error: { type: "Timeout", message, line: null, last: "Timeout" } } : { stopped: true });
  spawn();
}

export function usePy(): Snap {
  return useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    () => snap,
  );
}
