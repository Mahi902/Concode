import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { notice } from "../engine/dialog";

const EXAMS: Record<string, string> = { python: "https://concode-cert.mahi902.workers.dev/test/python" };
const PHRASE = "i want to exit";
/** Android only (ExamGuardPlugin.java): blocks screenshots, screen recording and screen sharing. */
const ExamGuard = registerPlugin<{ secure(options: { on: boolean }): Promise<void> }>("ExamGuard");
const guard = (on: boolean) => {
  if (Capacitor.getPlatform() === "android") ExamGuard.secure({ on }).catch(() => {});
};

export const examUrl = (courseId: string) => EXAMS[courseId];

export function openExam(finished: boolean, url: string, open: (url: string) => void) {
  if (!finished) notice("Not yet", "Finish every lesson to unlock the certificate exam.");
  else if (!navigator.onLine) notice("You are offline", "The certificate exam needs an internet connection.");
  else open(url);
}

/** The exam site, covering the whole app. The only way out is Exit, confirmed by typing. */
export default function ExamStage({ url, onExit }: { url: string; onExit: () => void }) {
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState("");
  const ready = typed.trim().toLowerCase() === PHRASE;
  const frame = useRef<HTMLIFrameElement>(null);
  // A new address on every entry, so the exam never continues where it was left.
  const [src] = useState(() => `${url}?app=${Date.now()}`);

  /** Tells the exam that this press is on Exit, so it is not counted as leaving. */
  const warnExam = () => frame.current?.contentWindow?.postMessage("concode:exit-dialog", new URL(url).origin);
  const stay = () => {
    setAsking(false);
    frame.current?.focus();
    frame.current?.contentWindow?.focus();
  };

  useEffect(() => {
    document.body.classList.add("exam-open");
    guard(true);
    const root = document.getElementById("root");
    root?.setAttribute("inert", "");
    return () => {
      document.body.classList.remove("exam-open");
      guard(false);
      root?.removeAttribute("inert");
    };
  }, []);

  return createPortal(
    <div
      className="exam-stage"
      // Any touch on the app's own parts (the whole bottom bar, the exit box) is not leaving the exam.
      onPointerDown={warnExam}
      onMouseDown={(e) => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); }}
    >
      <div className="stage-bar" onClick={(e) => { if (e.target === e.currentTarget) stay(); }}>
        <button
          type="button"
          onClick={() => { warnExam(); setTyped(""); setAsking(true); }}
        >
          Exit
        </button>
        <strong>Certificate exam</strong>
      </div>
      <iframe ref={frame} src={src} title="Certificate exam" allow="clipboard-write" />
      {asking && (
        <div className="exam-ask" role="dialog" aria-modal="true" aria-label="Leave the exam">
          <form onSubmit={(e) => { e.preventDefault(); if (ready) onExit(); }}>
            <p><strong>Leave the exam?</strong></p>
            <p>Pressing Stay keeps your test going. The question timer is still running. Leaving ends the test.</p>
            <label>Type <em>I want to exit</em>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            </label>
            <div>
              <button type="button" onClick={stay}>Stay</button>
              <button type="submit" disabled={!ready}>Exit</button>
            </div>
          </form>
        </div>
      )}
    </div>,
    document.body,
  );
}

const CERTIFICATES = "https://concode-cert.mahi902.workers.dev/certificates";

/** The certificate page inside the app. "Open in browser" is for downloading, which the app cannot do. */
export function CertViewer({ onClose }: { onClose: () => void }) {
  const [src] = useState(() => `${CERTIFICATES}?app=${Date.now()}`);
  return createPortal(
    <div className="exam-stage">
      <div className="stage-bar">
        <button type="button" onClick={onClose}>Close</button>
        <strong>Certificates</strong>
        <button type="button" onClick={() => window.open(CERTIFICATES, "_blank")}>Open in browser</button>
      </div>
      <iframe src={src} title="Certificates" allow="clipboard-write" />
    </div>,
    document.body,
  );
}
