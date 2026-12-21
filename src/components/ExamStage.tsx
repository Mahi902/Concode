import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { notice } from "../engine/dialog";

const EXAMS: Record<string, string> = { python: "https://concode-cert.mahi902.workers.dev/test/python" };
const PHRASE = "i want to exit";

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

  useEffect(() => {
    document.body.classList.add("exam-open");
    const root = document.getElementById("root");
    root?.setAttribute("inert", "");
    return () => {
      document.body.classList.remove("exam-open");
      root?.removeAttribute("inert");
    };
  }, []);

  return createPortal(
    <div className="exam-stage">
      <iframe src={url} title="Certificate exam" allow="clipboard-write" />
      <div className="exam-bar">
        <button type="button" onClick={() => { setTyped(""); setAsking(true); }}>Exit</button>
      </div>
      {asking && (
        <div className="exam-ask" role="dialog" aria-modal="true" aria-label="Leave the exam">
          <form onSubmit={(e) => { e.preventDefault(); if (ready) onExit(); }}>
            <p><strong>Leave the exam?</strong></p>
            <p>If a test is running, being here for more than a few seconds can end it.</p>
            <label>Type <em>I want to exit</em>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            </label>
            <div>
              <button type="button" onClick={() => setAsking(false)}>Stay</button>
              <button type="submit" disabled={!ready}>Exit</button>
            </div>
          </form>
        </div>
      )}
    </div>,
    document.body,
  );
}
