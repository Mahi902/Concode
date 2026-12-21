// Runs Python (Pyodide) off the main thread, so the app never freezes and a stuck program can be stopped.
// Messages in:  { type: "run", id, code, answers: string[], seed }
// Messages out: { type: "ready" } | { type: "out", kind: "out" | "err" | "in", text } |
//               { type: "done", id, needInput?: true, error?: { type, message } } | { type: "fatal", message }
//
// input() works like normal Python. Where the browser can pause Python in the middle of a line (stack
// switching), the program really stops at input(), the page shows a typing box, and the program carries on
// from the same spot when the answer arrives ({ type: "ask" } out, { type: "answer", id, text } in).
// Where it cannot, the old way is used: the run is stopped and reported as "needInput", the page shows a
// typing box, then runs the program again from the top with the new answer added. Output already shown
// is skipped, so it looks seamless.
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

let pending = null; // { id, resolve } while a live input() is waiting for the user

self.onmessage = async (ev) => {
  const m = ev.data;
  if (m && m.type === "answer") {
    if (pending && pending.id === m.id) {
      const { resolve } = pending;
      pending = null;
      const line = String(m.text);
      post({ type: "out", kind: "in", text: line + "\n" });
      resolve(line);
    }
    return;
  }
  if (!m || m.type !== "run") return;
  try {
    await booting;
  } catch {
    return;
  }

  // Each run gets fresh variables, like starting the program from scratch.
  const queue = Array.isArray(m.answers) ? m.answers.map(String) : [];
  let needed = false; // true once the program asked for an answer that has not been typed yet

  const out = (kind) => ({
    write: (buf) => {
      if (!needed) post({ type: "out", kind, text: decoder.decode(buf, { stream: true }) });
      return buf.length;
    },
  });
  py.setStdout(out("out"));
  py.setStderr(out("err"));

  const nextLine = () => {
    if (needed) return undefined;
    if (!queue.length) {
      needed = true;
      return undefined;
    }
    const line = queue.shift();
    post({ type: "out", kind: "in", text: line + "\n" });
    return line;
  };
  py.setStdin({ stdin: () => nextLine() });
  py.globals.set("_concode_next_line", nextLine);
  // Live input: tell the page to show the typing box, then wait for the answer.
  py.globals.set(
    "_concode_ask",
    () =>
      new Promise((resolve) => {
        pending = { id: m.id, resolve };
        post({ type: "ask", id: m.id });
      }),
  );

  const setup = [
    "import builtins, sys, random",
    "from pyodide.ffi import run_sync, can_run_sync",
    "class _ConcodeNeedInput(BaseException):",
    "    pass",
    "def _concode_input(prompt=''):",
    "    sys.stdout.write(str(prompt))",
    "    sys.stdout.flush()",
    "    if can_run_sync():",
    "        return run_sync(_concode_ask())",
    "    line = _concode_next_line()",
    "    if line is None:",
    "        raise _ConcodeNeedInput()",
    "    return line",
    "builtins.input = _concode_input",
    `random.seed(${Number(m.seed) || 1})`,
  ].join("\n");

  const globals = py.globals.get("dict")();
  let error;
  try {
    py.runPython(setup, { filename: "<concode>" });
    await py.runPythonAsync(String(m.code), { globals });
  } catch (e) {
    error = { type: String(e.type || e.name || "Error"), message: String(e.message || e) };
  } finally {
    // Push out any text printed without a final newline, so it cannot leak into the next run.
    try {
      py.runPython("import sys\nsys.stdout.flush()\nsys.stderr.flush()", { filename: "<concode>" });
    } catch {
      /* nothing to flush */
    }
    globals.destroy();
    pending = null;
  }
  if (needed) {
    post({ type: "done", id: m.id, needInput: true });
    return;
  }
  post({ type: "done", id: m.id, error });
};
