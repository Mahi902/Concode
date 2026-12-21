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

// Extra libraries are not bundled (too big), so they download from here the first time. Needs internet.
const booting = loadPyodide({
  indexURL: new URL("./pyodide/", import.meta.url).href,
  packageBaseUrl: "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/",
})
  .then(async (p) => {
    py = p;
    // Our own turtle module (the real one needs a desktop window).
    py.FS.mkdirTree("/concode");
    py.FS.writeFile("/concode/turtle.py", await (await fetch(new URL("./turtle.py", import.meta.url))).text());
    py.runPython("import sys, os\nsys.path.insert(0, '/concode')\nos.environ['MPLBACKEND'] = 'Agg'");
    post({ type: "ready" });
  })
  .catch((e) => {
    post({ type: "fatal", message: String((e && e.message) || e) });
    throw e;
  });
booting.catch(() => {});

let pending = null; // { id, resolve } while a live input() is waiting for the user

const note = (text) => post({ type: "out", kind: "out", text: text + "\n" });

/** Downloads whatever the program imports and does not have yet. */
async function install(code) {
  try {
    await py.loadPackagesFromImports(code, { messageCallback: () => {} });
    py.globals.set("_concode_src", code);
    const missing = py
      .runPython(
        "import importlib.util\nfrom pyodide.code import find_imports\n' '.join(sorted({n.split('.')[0] for n in find_imports(_concode_src) if not importlib.util.find_spec(n.split('.')[0])}))",
      )
      .split(" ")
      .filter(Boolean);
    if (!missing.length) return;
    await py.loadPackage("micropip", { messageCallback: () => {} });
    const micropip = py.pyimport("micropip");
    for (const name of missing) {
      note(`Installing ${name}...`);
      try {
        await micropip.install(name);
      } catch {
        note(`Could not install ${name}.`);
      }
    }
  } catch {
    // A syntax error is reported by the run itself. No internet shows up as a failed import.
  }
}

/** Sends charts and turtle drawings to the page as pictures. */
const PICTURES = `
def _concode_pictures():
    import sys, io, base64
    plt = sys.modules.get("matplotlib.pyplot")
    if plt:
        for n in plt.get_fignums():
            b = io.BytesIO()
            plt.figure(n).savefig(b, format="png", bbox_inches="tight")
            _concode_picture("data:image/png;base64," + base64.b64encode(b.getvalue()).decode())
        plt.close("all")
    t = sys.modules.get("turtle")
    if t and t._svg():
        _concode_picture("data:image/svg+xml;base64," + base64.b64encode(t._svg().encode()).decode())
        t._items.clear()
_concode_pictures()
`;

const HOME = "/home/project";

/** Lays the project out as real files, so open(), import and os work as usual. */
function writeProject(files) {
  py.runPython(`import os, shutil, sys
os.chdir("/")
shutil.rmtree("${HOME}", ignore_errors=True)
os.makedirs("${HOME}")
os.chdir("${HOME}")
if "${HOME}" not in sys.path:
    sys.path.insert(0, "${HOME}")
# Forget your modules from the last run, so edits are picked up.
for name, mod in list(sys.modules.items()):
    if str(getattr(mod, "__file__", "")).startswith("${HOME}"):
        del sys.modules[name]
sys.path_importer_cache.clear()`);
  for (const [path, text] of Object.entries(files)) {
    const full = `${HOME}/${path}`;
    py.FS.mkdirTree(full.slice(0, full.lastIndexOf("/")));
    if (!path.endsWith("/")) py.FS.writeFile(full, text);
  }
}

/** Reads the files back after a run. Only text files are kept. */
function readProject() {
  const found = {};
  const strict = new TextDecoder("utf-8", { fatal: true });
  const walk = (dir, prefix) => {
    const names = py.FS.readdir(dir).filter((n) => n !== "." && n !== ".." && n !== "__pycache__");
    if (!names.length && prefix) found[prefix] = "";
    for (const n of names) {
      const full = `${dir}/${n}`;
      if (py.FS.isDir(py.FS.stat(full).mode)) walk(full, `${prefix}${n}/`);
      else if (py.FS.stat(full).size > 200000) note(`${prefix}${n} is too big to save.`);
      else {
        try {
          found[prefix + n] = strict.decode(py.FS.readFile(full));
        } catch {
          note(`${prefix}${n} is not a text file, so it was not saved.`);
        }
      }
    }
  };
  walk(HOME, "");
  return found;
}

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

  const files = m.files || {};
  writeProject(files);
  // Do not try to download your own modules.
  const local = Object.keys(files).filter((p) => p.endsWith(".py")).map((p) => files[p]);
  await install([String(m.code), ...local].join("\n"));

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

  py.globals.set("_concode_picture", (url) => {
    if (!needed) post({ type: "picture", url });
  });
  py.runPython("import sys\nsys.modules.pop('turtle', None)");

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
    try {
      py.runPython(PICTURES);
    } catch (e) {
      note("Could not draw the picture: " + e.message);
    }
    // Push out any text printed without a final newline, so it cannot leak into the next run.
    try {
      py.runPython("import sys\nsys.stdout.flush()\nsys.stderr.flush()", { filename: "<concode>" });
    } catch {
      /* nothing to flush */
    }
    globals.destroy();
    pending = null;
  }
  if (!needed) {
    try {
      post({ type: "files", files: readProject() });
    } catch (e) {
      note("Could not save the files: " + e.message);
    }
  }
  if (needed) {
    post({ type: "done", id: m.id, needInput: true });
    return;
  }
  post({ type: "done", id: m.id, error });
};
