// Runs Python (Pyodide) off the main thread, so the app never freezes and a stuck program can be stopped.
// Messages in:  { type: "run", id, code, stdin }
// Messages out: { type: "ready" } | { type: "out", kind: "out" | "err" | "in", text } |
//               { type: "done", id, error?: { type, message } } | { type: "fatal", message }
import { loadPyodide } from "./pyodide/pyodide.mjs";

const post = (m) => self.postMessage(m);
const decoder = new TextDecoder();
let py = null;

const booting = loadPyodide({ indexURL: new URL("./pyodide/", import.meta.url).href })
  .then((p) => {
    py = p;
    post({ type: "ready" });
  })
  .catch((e) => {
    post({ type: "fatal", message: String((e && e.message) || e) });
    throw e;
  });
booting.catch(() => {});

self.onmessage = async (ev) => {
  const m = ev.data;
  if (!m || m.type !== "run") return;
  try {
    await booting;
  } catch {
    return;
  }

  // Each run gets fresh variables, like starting the program from scratch.
  const lines = String(m.stdin || "").split("\n");
  if (lines.length && lines[lines.length - 1] === "") lines.pop();

  const out = (kind) => ({
    write: (buf) => {
      post({ type: "out", kind, text: decoder.decode(buf, { stream: true }) });
      return buf.length;
    },
  });
  py.setStdout(out("out"));
  py.setStderr(out("err"));
  py.setStdin({
    stdin: () => {
      if (!lines.length) return undefined; // nothing left: Python raises EOFError
      const line = lines.shift();
      post({ type: "out", kind: "in", text: line + "\n" });
      return line;
    },
  });

  const globals = py.globals.get("dict")();
  let error;
  try {
    await py.runPythonAsync(String(m.code), { globals });
  } catch (e) {
    error = { type: String(e.type || e.name || "Error"), message: String(e.message || e) };
  } finally {
    // Push out any text printed without a final newline, so it cannot leak into the next run.
    try {
      py.runPython("import sys\nsys.stdout.flush()\nsys.stderr.flush()");
    } catch {
      /* nothing to flush */
    }
    globals.destroy();
  }
  post({ type: "done", id: m.id, error });
};
