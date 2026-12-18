import { useReducer } from "react";
import type { Lesson } from "../types";

/**
 * Runs one play-through of a lesson.
 * answering -> (check) -> feedback -> (continue) -> answering ... -> done
 */
export interface Session {
  index: number;
  phase: "answering" | "feedback" | "done";
  lastCorrect: boolean | null;
  scored: number; // scored steps answered so far
  correct: number;
  correctRun: number; // current streak of right answers
  wrongRun: number; // current streak of wrong answers
  bestRun: number;
}

type Action = { type: "answer"; correct: boolean } | { type: "next"; total: number };

const initial: Session = {
  index: 0,
  phase: "answering",
  lastCorrect: null,
  scored: 0,
  correct: 0,
  correctRun: 0,
  wrongRun: 0,
  bestRun: 0,
};

function reduce(s: Session, a: Action): Session {
  switch (a.type) {
    case "answer": {
      const correctRun = a.correct ? s.correctRun + 1 : 0;
      return {
        ...s,
        phase: "feedback",
        lastCorrect: a.correct,
        scored: s.scored + 1,
        correct: s.correct + (a.correct ? 1 : 0),
        correctRun,
        wrongRun: a.correct ? 0 : s.wrongRun + 1,
        bestRun: Math.max(s.bestRun, correctRun),
      };
    }
    case "next": {
      const last = s.index + 1 >= a.total;
      return last
        ? { ...s, phase: "done", lastCorrect: null }
        : { ...s, index: s.index + 1, phase: "answering", lastCorrect: null };
    }
  }
}

export function useLessonSession(lesson: Lesson) {
  const [session, dispatch] = useReducer(reduce, initial);
  const total = lesson.steps.length;
  const step = lesson.steps[Math.min(session.index, total - 1)];
  return {
    session,
    step,
    total,
    answer: (correct: boolean) => dispatch({ type: "answer", correct }),
    next: () => dispatch({ type: "next", total }),
    accuracy: session.scored ? session.correct / session.scored : 1,
    xpEarned: lesson.xp ?? 10 + 2 * session.correct,
  };
}
