import { useMemo, useRef, type KeyboardEvent } from "react";
import { highlightLines } from "../engine/highlight";

interface Props {
  value: string;
  onChange: (v: string) => void;
  errorLine: number | null;
  onRun: () => void;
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

const LINE = 24; // px, must match .code-area in styles.css

/** A code box with line numbers, colours, auto-indent and a row of keys for symbols. */
export default function CodeEditor({ value, onChange, errorLine, onRun }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const lines = value.split("\n");
  const html = useMemo(() => highlightLines(value, errorLine).join(""), [value, errorLine]);
  const width = Math.max(24, ...lines.map((l) => l.length)) + 3;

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

  return (
    <div className="editor">
      <div className="code-scroll">
        <div className="code-inner">
          <div className="gutter" aria-hidden="true">
            {lines.map((_, i) => (
              <span key={i} className={errorLine === i + 1 ? "err" : ""}>{i + 1}</span>
            ))}
          </div>
          <div className="code-area" style={{ height: lines.length * LINE + 24, minWidth: `${width}ch` }}>
            <pre className="code-hl" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
            <textarea
              ref={ta}
              className="code-input"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              autoComplete="off"
              wrap="off"
              aria-label="Python code"
            />
          </div>
        </div>
      </div>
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
    </div>
  );
}
