import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { highlightLines } from "../engine/highlight";
import { suggest, type Suggestion } from "../engine/suggest";
import { useSettings } from "../engine/settings";

interface Props {
  value: string;
  onChange: (v: string) => void;
  errorLine: number | null;
  onRun: () => void;
  suggestions: boolean; // off unless turned on in Settings
  /** Where to put the key row and suggestions (the bottom of the screen). Without it they sit under the code box. */
  dock?: HTMLElement | null;
}

/** Keys a phone keyboard makes awkward. `back` moves the caret left after inserting (to sit between a pair). */
const KEYS: { label: string; text: string; back?: number; wide?: boolean }[] = [
  { label: "Tab", text: "    ", wide: true },
  { label: "()", text: "()", back: 1 },
  { label: "[]", text: "[]", back: 1 },
  { label: "{}", text: "{}", back: 1 },
  { label: '""', text: '""', back: 1 },
  { label: "''", text: "''", back: 1 },
  { label: ":", text: ":" },
  { label: "=", text: "=" },
  { label: "#", text: "#" },
  { label: "_", text: "_" },
  { label: ".", text: "." },
  { label: ",", text: "," },
  { label: "+", text: "+" },
  { label: "-", text: "-" },
  { label: "*", text: "*" },
  { label: "/", text: "/" },
  { label: "<", text: "<" },
  { label: ">", text: ">" },
  { label: ")", text: ")" },
  { label: "]", text: "]" },
  { label: "}", text: "}" },
];

/** A code box with line numbers, colours, auto-indent and a row of keys for symbols. */
export default function CodeEditor({ value, onChange, errorLine, onRun, suggestions, dock }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const [caret, setCaret] = useState(-1); // -1 while text is selected or the box is not focused
  const lines = value.split("\n");
  const html = useMemo(() => highlightLines(value, errorLine), [value, errorLine]);
  const wrap = useSettings().codeWrap;
  const sug = useMemo(() => (suggestions && caret >= 0 ? suggest(value, caret) : { word: "", items: [] }), [suggestions, value, caret]);
  const width = Math.max(24, ...lines.map((l) => l.length)) + 3;
  const gutter = `calc(${String(lines.length).length}ch + 26px)`;

  const insert = (text: string, back = 0) => {
    const el = ta.current;
    if (!el) return;
    el.focus();
    // execCommand keeps the browser's undo history; setRangeText is the fallback.
    if (!document.execCommand("insertText", false, text)) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
      onChange(el.value);
    }
    if (back) {
      const p = el.selectionStart - back;
      el.setSelectionRange(p, p);
    }
  };

  /** Remember where the caret is, so suggestions follow it. A selection hides them. */
  const track = () => {
    const el = ta.current;
    setCaret(el && el.selectionStart === el.selectionEnd && document.activeElement === el ? el.selectionStart : -1);
  };

  const apply = (s: Suggestion) => {
    const el = ta.current;
    if (!el) return;
    el.focus();
    const end = el.selectionStart;
    const start = s.replace ? end - sug.word.length : end;
    const lineStart = el.value.lastIndexOf("\n", start - 1) + 1;
    const indent = el.value.slice(lineStart, start).match(/^\s*/)![0];
    let text = s.insert.replace(/\n/g, "\n" + indent);
    // [[ ]] marks a placeholder: leave it selected so typing replaces it.
    const a = text.indexOf("[["), b = text.indexOf("]]");
    const pick = a >= 0 && b > a ? [a, b - 2] : null;
    if (pick) text = text.slice(0, a) + text.slice(a + 2, b) + text.slice(b + 2);
    el.setSelectionRange(start, end);
    insert(text, 0);
    if (pick) el.setSelectionRange(start + pick[0], start + pick[1]);
    else if (s.back) el.setSelectionRange(el.selectionStart - s.back, el.selectionStart - s.back);
    track();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      return onRun();
    }
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      return insert("    ");
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      const el = e.currentTarget;
      const before = el.value.slice(0, el.selectionStart);
      const line = before.slice(before.lastIndexOf("\n") + 1);
      const indent = line.match(/^ */)![0];
      const deeper = /:\s*$/.test(line.split("#")[0]) ? "    " : "";
      e.preventDefault();
      insert("\n" + indent + deeper);
    }
  };

  const tools = (
    <>
      {suggestions && (
          <div className="suggest" role="toolbar" aria-label="Suggestions">
            {sug.items.length === 0 && <span className="suggest-empty">Suggestions show up as you type</span>}
            {sug.items.map((it) => (
              <button key={`${it.kind}-${it.label}`} type="button" className={`sug sug-${it.kind}`} onPointerDown={(e) => e.preventDefault()} onClick={() => apply(it)}>
                {it.label}
              </button>
            ))}
          </div>
        )}
        <div className="keys" role="toolbar" aria-label="Code keys">
          {KEYS.map((k) => (
            <button
              key={k.label}
              type="button"
              className={k.wide ? "key wide" : "key"}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => insert(k.text, k.back)}
            >
              {k.label}
            </button>
          ))}
        </div>
    </>
  );

  return (
    <div className="editor">
      <div className="code-scroll">
          {/* Each number shares a row with its line, so they stay level at any text size, wrapped or not. */}
          <div className={`code-area${wrap ? " wrap" : ""}`} style={{ ["--gutter" as string]: gutter, minWidth: wrap ? undefined : `calc(${width}ch + ${gutter} + 32px)` }}>
            <div className="code-hl" aria-hidden="true">
              {html.map((line, i) => (
                <div className="code-row" key={i}>
                  <span className={`ln${errorLine === i + 1 ? " err" : ""}`}>{i + 1}</span>
                  <div className="lt" dangerouslySetInnerHTML={{ __html: line }} />
                </div>
              ))}
            </div>
            <textarea
              ref={ta}
              className="code-input"
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                setCaret(e.target.selectionStart === e.target.selectionEnd ? e.target.selectionStart : -1);
              }}
              onKeyDown={onKeyDown}
              onScroll={(e) => { e.currentTarget.scrollTop = 0; e.currentTarget.scrollLeft = 0; }}
              onKeyUp={track}
              onSelect={track}
              onClick={track}
              onFocus={track}
              onBlur={() => setCaret(-1)}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              autoComplete="off"
              wrap={wrap ? "soft" : "off"}
              aria-label="Python code"
            />
          </div>
      </div>
      {dock ? createPortal(tools, dock) : tools}
    </div>
  );
}
