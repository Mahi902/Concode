import CourseLogo from "../components/CourseLogo";
import { getCourse } from "../content/loader";
import { href } from "../router";
import CourseSeal from "../components/CourseSeal";
import { useState } from "react";
import ExamStage, { examUrl, openExam } from "../components/ExamStage";
import { courseFinished, lessonKey, unlockedCount, useProgress } from "../engine/progress";
import { CourseIcon } from "../components/Icon";
import Icon from "../components/Icon";
import TopBar from "../components/TopBar";

/** Roadmap geometry (SVG units). The map is 360 wide; nodes wind left and right. */
const W = 360;
const ROW = 165; // vertical distance between lesson nodes
const BANNER = 125; // height reserved for a unit banner
const SWING = [0, 62, 96, 62, 0, -62, -96, -62]; // sideways offset pattern

interface Spot {
  kind: "node" | "banner";
  index: number; // lesson index
  x: number;
  y: number;
  title?: string;
}

export default function CoursePage({ courseId }: { courseId: string }) {
  const course = getCourse(courseId);
  const p = useProgress();
  const [exam, setExam] = useState<string | null>(null);

  if (!course)
    return (
      <>
        <TopBar back={{ to: href(), label: "Courses" }} />
        <main className="page"><p className="empty">That course doesn't exist.</p></main>
      </>
    );

  const total = course.lessons.length;
  const open = unlockedCount(course.id, course.lessons.map((l) => l.id), p); // lessons you may open
  const doneCount = course.lessons.filter((l) => p.completed[lessonKey(course.id, l.id)]).length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;
  const finished = courseFinished(course.id, course.lessons.map((l) => l.id), p);

  // Lay out banners and nodes top to bottom.
  const spots: Spot[] = [];
  let y = 20;
  course.lessons.forEach((l, i) => {
    if (l.unit) {
      spots.push({ kind: "banner", index: i, x: W / 2, y: y + 62, title: l.unit });
      y += BANNER;
    }
    spots.push({ kind: "node", index: i, x: W / 2 + SWING[i % SWING.length], y: y + 40 });
    y += ROW;
  });
  const url = examUrl(course.id);
  const height = y + (url ? ROW : 30);
  const nodes = spots.filter((s) => s.kind === "node");

  // One curved path piece between each pair of neighbouring nodes.
  const pieces = nodes.slice(1).map((n, k) => {
    const a = nodes[k];
    const mid = (a.y + n.y) / 2;
    return { d: `M ${a.x} ${a.y} C ${a.x} ${mid}, ${n.x} ${mid}, ${n.x} ${n.y}`, done: k + 1 < open };
  });

  return (
    <>
      <TopBar back={{ to: href(), label: "Courses" }} />
      <main className="page" style={{ ["--accent" as string]: course.color }}>
        <div className="course-head">
          <CourseLogo course={course} size={84} />
          <div className="course-head-text">
            <h1 className="h1">{course.title}</h1>
            <p className="muted">{course.description}</p>
            {total > 0 && (
              <div className="course-meter" aria-label={`${doneCount} of ${total} lessons finished`}>
                <div className="course-meter-bar"><span style={{ width: `${pct}%` }} /></div>
                <span className="course-meter-text">{finished ? "Finished" : `${doneCount} / ${total}`}</span>
              </div>
            )}
          </div>
          {finished && <CourseSeal courseId={course.id} size={56} />}
        </div>

        {total === 0 ? (
          <p className="empty">
            No lessons yet. Drop lesson files like <code>01-intro.json</code> into <code>content/courses/{course.id}/</code>.
          </p>
        ) : (
          <div className="roadmap" style={{ height }}>
            <svg className="roadmap-path" viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" aria-hidden="true">
              {pieces.map((pc, i) => (
                <path key={i} d={pc.d} className={pc.done ? "trail done" : "trail"} />
              ))}
            </svg>

            {spots.map((s) => {
              const l = course.lessons[s.index];
              const style = { left: `${(s.x / W) * 100}%`, top: s.y, ["--i" as string]: s.index };
              if (s.kind === "banner")
                return (
                  <div key={`b${s.index}`} className="unit-banner" style={{ top: s.y }}>
                    <span>{s.title}</span>
                  </div>
                );

              const rec = p.completed[lessonKey(course.id, l.id)];
              const isCurrent = s.index === open - 1 && !rec;
              const locked = s.index >= open;
              const state = rec ? "done" : isCurrent ? "current" : "locked";
              const inner = rec ? (
                <Icon name="check" size={32} />
              ) : locked ? (
                <Icon name="lock" size={26} />
              ) : l.icon ? (
                <CourseIcon icon={l.icon} size={32} />
              ) : (
                s.index + 1
              );
              const label = (
                <span className="node-label">
                  <strong>{l.title}</strong>
                  {rec && <em>{Math.round(rec.bestAccuracy * 100)}%</em>}
                </span>
              );

              return (
                <div key={l.id} className={`node ${state}`} style={style}>
                  {isCurrent && <span className="node-start">{doneCount === 0 ? "Start here" : "Next up"}</span>}
                  {locked ? (
                    <span className="node-btn" role="img" aria-label={`${l.title}, locked`}>{inner}</span>
                  ) : (
                    <a className="node-btn" href={href("course", course.id, "lesson", l.id)} aria-label={l.title}>{inner}</a>
                  )}
                  {label}
                </div>
              );
            })}

            {url ? (
              <div className={`node ${finished ? "current" : "locked"}`} style={{ left: "50%", top: y + 40 }}>
                <button type="button" className="node-btn cert-node" aria-label="Certificate exam" onClick={() => openExam(finished, url, setExam)}>
                  <Icon name={finished ? "trophy" : "lock"} size={30} />
                </button>
                <span className="node-label"><strong>Certificate</strong></span>
              </div>
            ) : (
              <div className="roadmap-end" style={{ top: height - 24 }}>
                <Icon name="trophy" size={28} />
              </div>
            )}
          </div>
        )}
      </main>
      {exam && <ExamStage url={exam} onExit={() => setExam(null)} />}
    </>
  );
}
