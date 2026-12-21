import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import CodeEditor from "../components/CodeEditor";
import Conny from "../mascot/Conny";
import type { Emotion } from "../mascot/emotions";
import Icon from "../components/Icon";
import FilePanel, { cleanPath, MAIN } from "../components/FilePanel";
import { readPicked, saveFile, shareProject, toJson } from "../engine/transfer";
import { mergeRunFiles, updateEnv, useEnv } from "../engine/playground";
import { runCode, sendAnswer, stopRun, usePy, warmUp, type ChunkKind } from "../engine/pyRunner";
import { explain, type Friendly } from "../engine/pyFriendly";
import { useSettings } from "../engine/settings";
import { href } from "../router";

interface Seg { kind: ChunkKind; text: string }
const MAX_OUT = 100_000;
const SPLIT_KEY = "concode:pg:split";
const SIDE_KEY = "concode:pg:side";
const MIN = 0.1; // the code box and the output box can each shrink to 1 part in 10
const MAX = 0.9;

const loadSplit = () => {
  const n = Number(localStorage.getItem(SPLIT_KEY));
  return n >= MIN && n <= MAX ? n : 0.55;
};

/** Height of the screen that is really visible. It shrinks when the phone keyboard opens. */
function useVisibleBox() {
  const read = () => {
    const v = window.visualViewport;
    return { top: v?.offsetTop ?? 0, height: v?.height ?? window.innerHeight };
  };
  const [box, setBox] = useState(read);
  useEffect(() => {
    const v = window.visualViewport;
    const on = () => setBox(read());
    v?.addEventListener("resize", on);
    v?.addEventListener("scroll", on);
    window.addEventListener("resize", on);
    return () => {
      v?.removeEventListener("resize", on);
      v?.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  return box;
}

export default function PlaygroundEditor({ id }: { id: string }) {
  const env = useEnv(id);
  const py = usePy();
  const { autocomplete } = useSettings();
  const box = useVisibleBox();
  const [out, setOut] = useState<Seg[]>([]);
  const [open, setOpen] = useState(MAIN);
  const [showFiles, setShowFiles] = useState(false);
  const [pics, setPics] = useState<string[]>([]);
  const [err, setErr] = useState<Friendly | null>(null);
  const [info, setInfo] = useState("");
  const [ran, setRan] = useState(false);
  const [waiting, setWaiting] = useState(false); // the program is waiting for you to type an answer
  const [typed, setTyped] = useState("");
  const [split, setSplit] = useState(loadSplit);
  const [side, setSide] = useState(() => localStorage.getItem(SIDE_KEY) === "1"); // code on the left, output on the right
  const [dock, setDock] = useState<HTMLDivElement | null>(null);

  const live = useRef(false); // the program is really paused at input() (no re-run needed)
  const shown = useRef(0); // characters of output already on screen
  const answers = useRef<string[]>([]);
  const seed = useRef(1);
  const attemptNo = useRef(0);
  const splitBox = useRef<HTMLDivElement>(null);
  const consoleEl = useRef<HTMLPreElement>(null);
  const answerEl = useRef<HTMLInputElement>(null);

  useEffect(() => warmUp(), []);
  useEffect(() => {
    document.body.classList.add("ide-open");
    return () => document.body.classList.remove("ide-open");
  }, []);

  // Keep the newest output in view.
  useLayoutEffect(() => {
    const el = consoleEl.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [out, waiting, typed]);

  useEffect(() => {
    if (waiting) answerEl.current?.focus();
  }, [waiting]);

  const append = useCallback((kind: ChunkKind, text: string) => {
    shown.current += text.length;
    if (shown.current > MAX_OUT) return;
    setOut((prev) => {
      const last = prev[prev.length - 1];
      return last && last.kind === kind ? [...prev.slice(0, -1), { kind, text: last.text + text }] : [...prev, { kind, text }];
    });
  }, []);

  /**
   * Runs the program. Where Python can pause for real, input() waits right there and the program carries on
   * after you press Enter. Where it cannot, the program stops at input(), and after you press Enter it runs
   * again from the top with every answer typed so far; the output you have already seen is skipped, so it
   * feels like one program that paused.
   */
  const attempt = async (code: string) => {
    const mine = ++attemptNo.current;
    const skip = shown.current;
    let pos = 0;
    const sent = env?.files ?? {};
    // main.py can also be opened and imported like any other file.
    const res = await runCode(code, answers.current, seed.current, (kind, text) => {
      if (mine !== attemptNo.current) return;
      const start = pos;
      pos += text.length;
      if (pos <= skip) return;
      append(kind, start < skip ? text.slice(skip - start) : text);
    }, () => {
      if (mine !== attemptNo.current) return;
      live.current = true;
      setTyped("");
      setWaiting(true);
    }, (url) => mine === attemptNo.current && setPics((v) => [...v, url]), { ...sent, [MAIN]: code }, (got) => {
      const { [MAIN]: main, ...rest } = got;
      if (main !== undefined && main !== code) updateEnv(id, { code: main });
      mergeRunFiles(id, sent, rest);
    });
    live.current = false;
    if (mine !== attemptNo.current) return;
    if (res.needInput) {
      setTyped("");
      setWaiting(true);
      return;
    }
    setWaiting(false);
    if (shown.current > MAX_OUT) { shown.current = 0; setOut((p) => [...p, { kind: "err", text: "\n(Output was cut off because it was very long.)\n" }]); }
    if (res.stopped) setInfo("Stopped.");
    else if (res.error) setErr(explain(res.error, code));
    else setInfo(`Finished in ${(res.ms / 1000).toFixed(2)} s`);
  };

  if (!env) {
    return (
      <main className="page">
        <a className="back" href={href("playground")}><Icon name="back" size={18} /> Playground</a>
        <p className="empty">That environment was not found. It may have been deleted.</p>
      </main>
    );
  }

  const running = py.busy || waiting;
  const files = env.files ?? {};
  const file = open !== MAIN && open in files ? open : MAIN;

  const project = { name: env.name, code: env.code, files };

  const importFiles = async (list: File[]) => {
    const next = { ...files };
    let code = env.code;
    const skipped: string[] = [];
    for (const f of list) {
      const text = await readPicked(f);
      const path = cleanPath(f.name);
      if (text === null || !path) skipped.push(f.name);
      else if ((path === MAIN || path in next) && !window.confirm(`Replace ${path}?`)) continue;
      else if (path === MAIN) code = text;
      else next[path] = text;
    }
    updateEnv(env.id, { code, files: next });
    if (skipped.length) window.alert(`Only text files under 1 MB can be imported. Skipped: ${skipped.join(", ")}`);
  };

  const run = () => {
    if (running) return;
    setOut([]);
    setPics([]);
    setErr(null);
    setInfo("");
    setRan(true);
    setWaiting(false);
    shown.current = 0;
    answers.current = [];
    seed.current = 1 + Math.floor(Math.random() * 1_000_000);
    void attempt(env.code);
  };

  const stop = () => {
    if (waiting && !live.current) {
      attemptNo.current++;
      setWaiting(false);
      setInfo("Stopped.");
    } else {
      stopRun();
    }
  };

  const submitAnswer = () => {
    if (!waiting) return;
    const line = typed.replace(/\r?\n/g, " ");
    setWaiting(false);
    setTyped("");
    if (live.current) {
      // The program is paused right at input(); hand it the answer and it carries on.
      live.current = false;
      sendAnswer(line);
      return;
    }
    answers.current = [...answers.current, line];
    // Show what was typed straight away. The re-run skips over this part of its own output.
    append("in", line + "\n");
    void attempt(env.code);
  };

  /** Pull the tab to resize. Just tap it (no pulling) to turn the layout: stacked, or code left and output right. */
  const dragStart = (e: RPointerEvent<HTMLDivElement>) => {
    const wrap = splitBox.current;
    if (!wrap) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = wrap.getBoundingClientRect();
    const grip = side ? e.currentTarget.offsetWidth : e.currentTarget.offsetHeight;
    const x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
      moved = true;
      const r = side
        ? (ev.clientX - rect.left - grip / 2) / (rect.width - grip)
        : (ev.clientY - rect.top - grip / 2) / (rect.height - grip);
      setSplit(Math.min(MAX, Math.max(MIN, r)));
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (!moved && ev.type === "pointerup") {
        setSide((v) => (localStorage.setItem(SIDE_KEY, v ? "0" : "1"), !v));
      } else {
        setSplit((v) => (localStorage.setItem(SPLIT_KEY, String(v)), v));
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const emotion: Emotion = running ? "curious" : err ? "oops" : ran && info ? "happy" : "wink";
  const booting = py.boot === "loading" || py.boot === "idle";

  return (
    <div className={`ide${side ? " side" : ""}`} style={{ top: box.top, height: box.height }}>
      <header className="ide-top">
        <a className="ide-back" href={href("playground", env.lang)} aria-label="Back to Playground"><Icon name="back" size={22} /></a>
        <input
          className="ide-name"
          value={env.name}
          maxLength={30}
          aria-label="Program name"
          onChange={(e) => updateEnv(env.id, { name: e.target.value })}
          onBlur={(e) => !e.target.value.trim() && updateEnv(env.id, { name: "My program" })}
        />
        <button className="link-btn" aria-expanded={showFiles} onClick={() => setShowFiles((v) => !v)}>Files</button>
        {running ? (
          <button className="btn danger ide-run" onClick={stop}><Icon name="close" size={18} /> Stop</button>
        ) : (
          <button className="btn primary ide-run" onClick={run} disabled={py.boot === "failed"}>
            <svg className="icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15a1 1 0 0 0 1.500.9l12-7.500a1 1 0 0 0 0-1.800l-12-7.500A1 1 0 0 0 7 4.500z" /></svg> Run
          </button>
        )}
      </header>

      {showFiles && (
        <FilePanel
          onImport={(list) => void importFiles(list)}
          onExportFile={() => void saveFile(file.split("/").pop()!, file === MAIN ? env.code : files[file]).catch(() => {})}
          onExportProject={() => void saveFile(`${env.name}.concode.json`, toJson(project)).catch(() => {})}
          onShare={() => void shareProject(project).then((m) => m && window.alert(m))}
          files={files}
          active={file}
          onOpen={(f) => (setOpen(f), setShowFiles(false))}
          onAdd={(f) => {
            updateEnv(env.id, { files: { ...files, [f]: "" } });
            if (!f.endsWith("/")) (setOpen(f), setShowFiles(false));
          }}
          onDelete={(f) =>
            updateEnv(env.id, {
              files: Object.fromEntries(Object.entries(files).filter(([k]) => (f.endsWith("/") ? !k.startsWith(f) : k !== f))),
            })
          }
        />
      )}
      {file !== MAIN && <div className="ide-open-file">{file}</div>}

      <div className={`ide-split${side ? " side" : ""}`} ref={splitBox}>
        <section className="ide-code" style={{ flexBasis: `calc((100% - var(--grip)) * ${split})` }}>
          <CodeEditor
            key={file}
            value={file === MAIN ? env.code : files[file]}
            onChange={(v) => updateEnv(env.id, file === MAIN ? { code: v } : { files: { ...files, [file]: v } })}
            errorLine={file === MAIN ? (err?.line ?? null) : null}
            onRun={run}
            suggestions={autocomplete}
            dock={dock}
          />
        </section>

        <div
          className="ide-grip"
          role="separator"
          aria-orientation={side ? "vertical" : "horizontal"}
          aria-label="Drag to resize. Tap to switch between stacked and side by side."
          onPointerDown={dragStart}
        >
          <span className="ide-tab" />
        </div>

        <section className="ide-out" aria-live="polite">
          <div className="ide-out-head">
            <strong>Output</strong>
            {(out.length > 0 || pics.length > 0) && !running && <button className="link-btn" onClick={() => (setOut([]), setPics([]), setErr(null), setInfo(""), shown.current = 0)}>Clear</button>}
          </div>
          <pre className="console" ref={consoleEl} onClick={() => answerEl.current?.focus()}>
            {out.length === 0 && !waiting ? <span className="console-empty">{running ? "Running..." : "Output shows up here."}</span> : null}
            {out.map((s, i) => <span key={i} className={`c-${s.kind}`}>{s.text}</span>)}
            {waiting && (
              <input
                ref={answerEl}
                className="console-answer"
                value={typed}
                style={{ width: `${Math.max(2, typed.length + 1)}ch` }}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    submitAnswer();
                  }
                }}
                enterKeyHint="send"
                aria-label="Type your answer and press Enter"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
              />
            )}
          </pre>
          {pics.length > 0 && (
            <div className="ide-pics">
              {pics.map((u, i) => <img key={i} src={u} alt={`Drawing ${i + 1}`} />)}
            </div>
          )}

          <div className={`ide-status${err ? " bad" : ""}`} role={err ? "alert" : undefined}>
            <Conny emotion={emotion} size={52} key={emotion} />
            <div className="ide-status-text">
              {err ? (
                <>
                  <strong>{err.title}</strong>
                  <p>{err.body}</p>
                  {err.lineText && <code className="pg-line">{err.line}  {err.lineText}</code>}
                  {err.tip && <p className="pg-tip">{err.tip}</p>}
                  <small>Python said: {err.raw}</small>
                </>
              ) : py.boot === "failed" ? (
                <p>Python could not start here. <button className="link-btn" onClick={() => warmUp()}>Try again</button></p>
              ) : waiting ? (
                <p>Your program is waiting. Type an answer and press Enter.</p>
              ) : py.busy ? (
                <p>Running...</p>
              ) : booting && !info ? (
                <p><span className="spinner" aria-hidden="true" /> Getting Python ready. Only the first time.</p>
              ) : info ? (
                <p>{info}</p>
              ) : (
                <p>Press Run to see what your code does.</p>
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="ide-dock" ref={setDock} />
    </div>
  );
}
