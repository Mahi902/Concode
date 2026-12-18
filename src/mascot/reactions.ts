import type { Session } from "../engine/session";
import type { Step } from "../types";
import type { Emotion } from "./emotions";

/** Decides how Conny feels right now, based on the lesson session. Edit freely. */
export function emotionFor(session: Session, step: Step, accuracy: number): Emotion {
  if (session.phase === "done") {
    if (accuracy === 1) return "celebrate";
    if (accuracy >= 0.7) return "proud";
    if (accuracy >= 0.4) return "determined";
    return "sad";
  }

  if (session.phase === "feedback") {
    if (session.lastCorrect) {
      if (session.correctRun >= 5) return "proud";
      if (session.correctRun >= 3) return "excited";
      return "happy";
    }
    if (session.wrongRun >= 3) return "worried";
    if (session.wrongRun >= 2) return "sad";
    return "oops";
  }

  // answering
  if (step.type === "info") return "curious";
  if (session.wrongRun > 0) return "determined";
  return session.index === 0 ? "idle" : "thinking";
}
