import { useCallback, useEffect, useRef, useState } from "react";
import { getCourse, getLesson } from "../content/loader";
import { go, href } from "../router";
import { MASTER_LESSON } from "../engine/badges";
import { completeLesson, liveStreak, unlockedCount, useProgress, xpToday } from "../engine/progress";
import { useSettings } from "../engine/settings";
import CountUp from "../components/CountUp";
import { useLessonSession } from "../engine/session";
import { StepView, isScored } from "../components/steps/registry";
import Confetti from "../components/Confetti";
import Icon from "../components/Icon";
import Conny from "../mascot/Conny";
import { emotionFor } from "../mascot/reactions";
import { lineFor } from "../mascot/lines";

export default function LessonPage({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const lesson = getLesson(courseId, lessonId);
  const course = getCourse(courseId);
  const p = useProgress();
  if (!lesson || !course)
    return (
      <main className="page">
        <p className="empty">Lesson not found.</p>
        <a className="btn" href={href()}>Home</a>
      </main>
    );
  const ids = course.lessons.map((l) => l.id);
  if (ids.indexOf(lessonId) >= unlockedCount(courseId, ids, p))
    return (
      <main className="page">
        <p className="empty">Finish the lessons before this one first. Then it opens up.</p>
        <a className="btn" href={href("course", courseId)}>Back to the course</a>
      </main>
    );
  return <Player key={`${courseId}/${lessonId}`} courseId={courseId} lessonId={lessonId} />;
}

function Player({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const lesson = getLesson(courseId, lessonId)!;
  const { session, step, total, answer, next, accuracy, xpEarned } = useLessonSession(lesson);
  const [draft, setDraftState] = useState<{ check: () => boolean } | null>(null);
  const saved = useRef(false);
  const p = useProgress();
  const { dailyGoal } = useSettings();
  // What things looked like before this lesson counted, so the summary can say what changed.
  const before = useRef({ streak: liveStreak(p), goalMet: xpToday(p) >= dailyGoal });

  // wrapped in an object so React doesn't treat the check function as a state updater
  const setDraft = useCallback((check: (() => boolean) | null) => setDraftState(check ? { check } : null), []);

  const exit = () => go("course", courseId);
  const scored = isScored(step);
  const feedback = session.phase === "feedback";
  const status = feedback ? (session.lastCorrect ? "correct" : "wrong") : "answering";

  useEffect(() => {
    if (session.phase === "done" && !saved.current) {
      saved.current = true;
      completeLesson(courseId, lessonId, xpEarned, accuracy);
    }
  }, [session.phase, courseId, lessonId, xpEarned, accuracy]);

  // Clear the old step's draft when moving on. Doing this here (not in an effect) matters:
  // the new step sets its own draft in an effect, and a parent effect would run after it and wipe it.
  const advance = () => {
    setDraftState(null);
    next();
  };

  const primary = () => {
    if (!draft && !feedback) return;
    if (feedback) return advance();
    if (!scored) return advance();
    answer(draft!.check());
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) primary();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const emotion = emotionFor(session, step, accuracy);

  if (session.phase === "done") {
    const streak = liveStreak(p);
    const streakUp = saved.current && streak > before.current.streak;
    const goalNow = saved.current && !before.current.goalMet && xpToday(p) >= dailyGoal;
    return (
      <main className="page done">
        {accuracy >= 0.7 && <Confetti />}
        <div className="done-conny"><Conny emotion={emotion} size={200} /></div>
        <div className="bubble pop">{lineFor(emotion)}</div>
        <h1 className="h1">{lesson.title} complete</h1>
        <div className="summary">
          <div style={{ ["--i" as string]: 0 }}><strong>+<CountUp to={xpEarned} delay={300} /></strong><span>XP</span></div>
          <div style={{ ["--i" as string]: 1 }}><strong><CountUp to={Math.round(accuracy * 100)} delay={450} suffix="%" /></strong><span>accuracy</span></div>
          <div style={{ ["--i" as string]: 2 }}><strong><CountUp to={session.bestRun} delay={600} ms={500} /></strong><span>best run</span></div>
        </div>
        {streakUp && (
          <div className="win-card streak-win">
            <span className="win-icon"><Icon name="flame" size={30} /></span>
            <span><strong>{streak}-day streak</strong><small>{streak === 1 ? "A new streak begins!" : "Come back tomorrow to keep it going."}</small></span>
          </div>
        )}
        {goalNow && (
          <div className="win-card goal-win" style={{ ["--d" as string]: "250ms" }}>
            <span className="win-icon"><Icon name="target" size={30} /></span>
            <span><strong>Daily goal reached</strong><small>{dailyGoal} XP done for today.</small></span>
          </div>
        )}
        {saved.current && `${courseId}/${lessonId}` === MASTER_LESSON && (
          <div className="win-card goal-win" style={{ ["--d" as string]: "400ms" }}>
            <span className="win-icon"><Icon name="crown" size={30} /></span>
            <span><strong>Python Master</strong><small>You finished the whole Python course. The highest badge is yours.</small></span>
          </div>
        )}
        <button className="btn primary" onClick={exit}>Continue</button>
      </main>
    );
  }

  return (
    <div className="lesson-shell">
      <header className="lesson-top">
        <button className="close" onClick={exit} aria-label="Leave lesson"><Icon name="close" size={22} /></button>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={session.index}>
          <div className="progress-fill" style={{ width: `${(session.index / total) * 100}%` }} />
        </div>
        {session.correctRun >= 3 && (
          <span className="combo" key={session.correctRun} title="Right answers in a row"><Icon name="flame" size={18} /> {session.correctRun}</span>
        )}
      </header>

      <main className="lesson-main">
        <div className="coach">
          <Conny emotion={emotion} size={96} />
          <div className="bubble" key={`${emotion}-${session.index}`}>{lineFor(emotion, session.index)}</div>
        </div>
        <StepView key={session.index} step={step} status={status} setDraft={setDraft} />
      </main>

      <footer className={`lesson-bar ${feedback ? (session.lastCorrect ? "good" : "bad") : ""}`}>
        <div className="lesson-bar-inner">
          <div className="feedback">
            {feedback && (
              <>
                <span className={`fb-icon ${session.lastCorrect ? "ok" : "no"}`}><Icon name={session.lastCorrect ? "check" : "close"} size={22} /></span>
                <strong>{session.lastCorrect ? "Correct!" : "Not quite"}</strong>
                {"explanation" in step && step.explanation && <span className="fb-text">{step.explanation}</span>}
              </>
            )}
          </div>
          <button className="btn primary" disabled={!feedback && !draft} onClick={primary}>
            {feedback || !scored ? "Continue" : "Check"}
          </button>
        </div>
      </footer>
    </div>
  );
}
