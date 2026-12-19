import { courses } from "../content/loader";
import { href } from "../router";
import { PRICES, balance, dayKey, dismissBroken, dismissShielded, lessonKey, liveStreak, streakAtRisk, unlockedCount, useProgress, xpToday, type Progress } from "../engine/progress";
import { levelInfo } from "../engine/badges";
import { useSettings } from "../engine/settings";
import { CourseIcon } from "../components/Icon";
import Icon from "../components/Icon";
import GoalRing from "../components/GoalRing";
import TopBar from "../components/TopBar";
import Conny from "../mascot/Conny";
import type { Emotion } from "../mascot/emotions";
import { lineFor } from "../mascot/lines";

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? "Hello, night owl" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

/** The lesson to offer on the Continue card: where you left off, else the first unfinished one. */
function nextUp(p: Progress) {
  const first = p.last ? courses.find((c) => c.id === p.last!.course) : undefined;
  for (const c of first ? [first, ...courses] : courses) {
    if (!c.lessons.length) continue;
    const ids = c.lessons.map((l) => l.id);
    const l = c.lessons[unlockedCount(c.id, ids, p) - 1];
    if (!p.completed[lessonKey(c.id, l.id)]) return { course: c, lesson: l, done: ids.filter((id) => p.completed[lessonKey(c.id, id)]).length };
  }
  return null;
}

export default function Home() {
  const p = useProgress();
  const { name, dailyGoal } = useSettings();
  const streak = liveStreak(p);
  const today = xpToday(p);
  const met = today >= dailyGoal;
  const risk = streakAtRisk(p);
  const lvl = levelInfo(p.xp);
  const next = nextUp(p);
  const who = name ? `, ${name}` : "";

  let emotion: Emotion;
  let say: string;
  if (p.xp === 0) [emotion, say] = ["excited", `Welcome${who}! Ready for your first lesson?`];
  else if (met) [emotion, say] = ["proud", `Daily goal done${who}. Amazing work!`];
  else if (risk) [emotion, say] = ["curious", `Your ${streak}-day streak needs a lesson today${who}.`];
  else if (streak > 0) [emotion, say] = ["happy", `${streak}-day streak${who}. ${lineFor("happy")}`];
  else [emotion, say] = ["sleepy", lineFor("sleepy")];

  return (
    <>
      <TopBar />
      <main className="page">
        <section className="hero">
          <Conny emotion={emotion} size={96} key={emotion} />
          <div className="hero-text">
            <div className="greet">{greeting()}{who}</div>
            <div className="bubble" key={say}>{say}</div>
          </div>
        </section>

        {next && (
          <a className="continue" href={href("course", next.course.id, "lesson", next.lesson.id)} style={{ ["--accent" as string]: next.course.color }}>
            <span className="continue-icon"><CourseIcon icon={next.lesson.icon ?? next.course.icon} size={30} /></span>
            <span className="continue-text">
              <small>{next.done === 0 ? "Start here" : "Continue"}</small>
              <strong>{next.lesson.title}</strong>
              <span>{next.course.title}, lesson {next.done + 1} of {next.course.lessons.length}</span>
            </span>
            <span className="continue-go"><Icon name="back" size={22} /></span>
          </a>
        )}

        <section className="today" aria-label="Today">
          <GoalRing value={today} goal={dailyGoal} />
          <div className="today-text">
            <strong>{met ? "Goal reached" : "Daily goal"}</strong>
            <span>{Math.min(today, dailyGoal)} / {dailyGoal} XP</span>
            <span className="level-chip">Level {lvl.level}</span>
          </div>
          <div className={`streak-box ${streak > 0 ? (risk ? "risk" : "safe") : "none"}`}>
            <span className="streak-flame"><Icon name="flame" size={34} /></span>
            <strong>{streak}</strong>
            <small>{streak === 0 ? "start one" : risk ? (p.shields > 0 ? "shield ready" : "do a lesson") : "safe today"}</small>
          </div>
        </section>

        <a className="playground-card" href={href("playground")}>
          <span className="playground-icon"><Icon name={p.playground ? "code" : "lock"} size={30} /></span>
          <span className="playground-text">
            <strong>Playground</strong>
            <span>{p.playground ? "Write and run your own code. Works offline." : `Locked. Unlock it forever for ${PRICES.playground} XP (you have ${balance(p)}).`}</span>
          </span>
        </a>

        <h1 className="h1">Courses</h1>
        {courses.length === 0 ? (
          <p className="empty">
            No courses yet. Add a folder in <code>content/courses/</code> with a <code>course.json</code> and it shows up here.
          </p>
        ) : (
          <div className="course-list">
            {courses.map((c, i) => {
              const done = c.lessons.filter((l) => p.completed[lessonKey(c.id, l.id)]).length;
              return (
                <a key={c.id} className="course" href={href("course", c.id)} style={{ ["--accent" as string]: c.color, ["--i" as string]: i }}>
                  <span className="course-icon"><CourseIcon icon={c.icon} /></span>
                  <span className="course-text">
                    <strong>{c.title}</strong>
                    <span>{c.description}</span>
                  </span>
                  <span className="course-count">{done}/{c.lessons.length}</span>
                </a>
              );
            })}
          </div>
        )}
      </main>

      {p.shielded && !p.shielded.seen && (
        <div className="modal-back" role="dialog" aria-modal="true" aria-label="Streak protected">
          <div className="modal">
            <div className="shield-win" aria-hidden="true"><Icon name="shield" size={72} /></div>
            <Conny emotion="happy" size={110} />
            <h2 className="modal-title">Your streak was protected</h2>
            <p className="muted">{p.shielded.days === 1 ? "You missed a day, so a streak protection covered it." : `You missed ${p.shielded.days} days, so ${p.shielded.days} streak protections covered them.`} Finish a lesson today to keep your {p.streak}-day streak going.</p>
            <div className="modal-actions"><button className="btn primary" onClick={dismissShielded}>Keep going</button></div>
          </div>
        </div>
      )}

      {p.broken && !p.broken.seen && p.lastDay !== dayKey() && (
        <div className="modal-back" role="dialog" aria-modal="true" aria-label="Streak ended">
          <div className="modal">
            <div className="broken-flame" aria-hidden="true"><Icon name="flame" size={72} /></div>
            <Conny emotion="sad" size={110} />
            <h2 className="modal-title">Your {p.broken.length}-day streak ended</h2>
            <p className="muted">Everyone misses a day sometimes. Finish a lesson today and you'll start a fresh streak.{p.longestStreak > 0 && ` Your best is ${p.longestStreak} ${p.longestStreak === 1 ? "day" : "days"}.`}</p>
            <div className="modal-actions"><button className="btn primary" onClick={dismissBroken}>Start a new streak</button></div>
          </div>
        </div>
      )}
    </>
  );
}
