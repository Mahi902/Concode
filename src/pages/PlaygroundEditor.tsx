import { useEffect, useRef, useState } from "react";
import TopBar from "../components/TopBar";
import CodeEditor from "../components/CodeEditor";
import Conny from "../mascot/Conny";
import type { Emotion } from "../mascot/emotions";
import Icon from "../components/Icon";
import { updateEnv, useEnv } from "../engine/playground";
import { runCode, stopRun, usePy, warmUp, type ChunkKind } from "../engine/pyRunner";
import { explain, type Friendly } from "../engine/pyFriendly";
import { useSettings } from "../engine/settings";
import { href } from "../router";

interface Seg { kind: ChunkKind; text: string }
const MAX_OUT = 100_000;

export default function PlaygroundEditor({ id }: { id: string }) {
  const env = useEnv(id);
  const py = usePy();
  const { suggestions } = useSettings();
  const [out, setOut] = useState<Seg[]>([]);
  const [err, setErr] = useState<Friendly | null>(null);
  const [info, setInfo] = useState("");
  const [ran, setRan] = useState(false);
  const [showInput, setShowInput] = useState(!!env?.input);
  const size = useRef(0);

  useEffect(() => warmUp(), []);

  if (!env) {
    return (
      <>
        <TopBar back={{ to: href("playground"), label: "Playground" }} />
        <main className="page"><p className="empty">That environment was not found. It may have been deleted.</p></main>
      </>
    );
  }

  const append = (kind: ChunkKind, text: string) => {
    size.current += text.length;
    if (size.current > MAX_OUT) return;
    setOut((prev) => {
      const last = prev[prev.length - 1];
      return last && last.kind === kind ? [...prev.slice(0, -1), { kind, text: last.text + text }] : [...prev, { kind, text }];
    });
  };

  const run = async () => {
    if (py.busy) return;
    setOut([]);
    setErr(null);
    setInfo("");
    setRan(true);
    size.current = 0;
    const res = await runCode(env.code, env.input, append);
    if (size.current > MAX_OUT) append("err", "\n(Output was cut off because it was very long.)\n");
    if (res.stopped) setInfo("Stopped.");
    else if (res.error) setErr(explain(res.error, env.code));
    else setInfo(`Finished in ${(res.ms / 1000).toFixed(2)} s`);
  };

  const emotion: Emotion = py.busy ? "curious" : err ? "oops" : ran && info ? "happy" : "wink";
  const booting = py.boot === "loading" || py.boot === "idle";

  return (
    <>
      <TopBar back={{ to: href("playground", env.lang), label: "Playground" }} />
      <main className="page pg-editor">
        <div className="pg-head">
          <input
            className="pg-name"
            value={env.name}
            maxLength={30}
            aria-label="Environment name"
            onChange={(e) => updateEnv(env.id, { name: e.target.value })}
            onBlur={(e) => !e.target.value.trim() && updateEnv(env.id, { name: "My program" })}
          />
          {py.busy ? (
            <button className="btn danger run" onClick={() => stopRun()}><Icon name="close" size={20} /> Stop</button>
          ) : (
            <button className="btn primary run" onClick={() => void run()} disabled={py.boot === "failed"}>
              <svg className="icon" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15a1 1 0 0 0 1.500.9l12-7.500a1 1 0 0 0 0-1.800l-12-7.500A1 1 0 0 0 7 4.500z" /></svg> Run
            </button>
          )}
        </div>

        {booting && <div className="pg-status"><span className="spinner" aria-hidden="true" /> Getting Python ready. This only takes a moment the first time.</div>}
        {py.boot === "failed" && (
          <div className="pg-status bad">
            Python could not start here. <button className="link-btn" onClick={() => warmUp()}>Try again</button>
          </div>
        )}

        <CodeEditor value={env.code} onChange={(v) => updateEnv(env.id, { code: v })} errorLine={err?.line ?? null} onRun={() => void run()} suggestions={suggestions} />

        <section className="pg-input">
          <button className="pg-toggle" aria-expanded={showInput} onClick={() => setShowInput(!showInput)}>
            Input for input() {env.input.trim() ? "(filled)" : ""} <span className={showInput ? "flip" : ""}>v</span>
          </button>
          {showInput && (
            <>
              <textarea
                className="fill-input"
                rows={3}
                value={env.input}
                placeholder={"One answer per line, in the order your code asks.\nSam\n12"}
                onChange={(e) => updateEnv(env.id, { input: e.target.value })}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
              <p className="muted small">When your code calls input(), it reads the next line from here.</p>
            </>
          )}
        </section>

        <section className="pg-output" aria-live="polite">
          <div className="pg-output-head">
            <Conny emotion={emotion} size={54} key={emotion} />
            <strong>Output</strong>
            {info && <span className="muted small">{info}</span>}
            {out.length > 0 && <button className="link-btn" onClick={() => (setOut([]), setErr(null), setInfo(""))}>Clear</button>}
          </div>
          <pre className="console">
            {out.length === 0 && !err ? <span className="console-empty">{py.busy ? "Running..." : "Press Run to see what your code does."}</span> : null}
            {out.map((s, i) => <span key={i} className={`c-${s.kind}`}>{s.text}</span>)}
          </pre>

          {err && (
            <div className="pg-error" role="alert">
              <strong>{err.title}</strong>
              <p>{err.body}</p>
              {err.lineText && <code className="pg-line">{err.line}  {err.lineText}</code>}
              {err.tip && <p className="pg-tip">{err.tip}</p>}
              <small>Python said: {err.raw}</small>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
