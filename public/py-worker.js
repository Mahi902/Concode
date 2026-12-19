// Runs Python (Pyodide) off the main thread, so the app never freezes and a stuck program can be stopped.
// Messages in:  { type: "run", id, code, answers: string[], seed }
// Messages out: { type: "ready" } | { type: "out", kind: "out" | "err" | "in", text } |
//               { type: "done", id, needInput?: true, error?: { type, message } } | { type: "fatal", message }
//
// input() works like normal Python: when the program asks for a line the user has not typed yet,
// the run is stopped and reported as "needInput". The page shows a typing box, then runs the program
// again from the top with the new answer added. Output already shown is skipped, so it looks seamless.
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

  const setup = [
    "import builtins, sys, random",
    "class _ConcodeNeedInput(BaseException):",
    "    pass",
    "def _concode_input(prompt=''):",
    "    sys.stdout.write(str(prompt))",
    "    sys.stdout.flush()",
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
  }
  if (needed) {
    post({ type: "done", id: m.id, needInput: true });
    return;
  }
  post({ type: "done", id: m.id, error });
};
