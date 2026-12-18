import { getCourse } from "../content/loader";
import { href } from "../router";
import { lessonKey, unlockedCount, useProgress } from "../engine/progress";
import { CourseIcon } from "../components/Icon";
import Icon from "../components/Icon";
import TopBar from "../components/TopBar";

export default function CoursePage({ courseId }: { courseId: string }) {
  const course = getCourse(courseId);
  const p = useProgress();

  if (!course)
    return (
      <>
        <TopBar back={{ to: href(), label: "Courses" }} />
        <main className="page"><p className="empty">That course doesn't exist.</p></main>
      </>
    );

  const open = unlockedCount(course.id, course.lessons.map((l) => l.id), p);
  const hidden = course.lessons.length - open;

  return (
    <>
      <TopBar back={{ to: href(), label: "Courses" }} />
      <main className="page" style={{ ["--accent" as string]: course.color }}>
        <div className="course-head">
          <span className="course-icon big"><CourseIcon icon={course.icon} size={40} /></span>
          <div>
            <h1 className="h1">{course.title}</h1>
            <p className="muted">{course.description}</p>
          </div>
        </div>

        {course.lessons.length === 0 ? (
          <p className="empty">
            No lessons yet. Drop lesson files like <code>01-intro.json</code> into <code>content/courses/{course.id}/</code>.
          </p>
        ) : (
          <ol className="lesson-list">
            {course.lessons.slice(0, open).map((l, i) => {
              const rec = p.completed[lessonKey(course.id, l.id)];
              return (
                <li key={l.id}>
                  <a className={`lesson ${rec ? "done" : ""}`} href={href("course", course.id, "lesson", l.id)}>
                    <span className="lesson-badge">{rec ? <Icon name="check" size={22} /> : l.icon ? <CourseIcon icon={l.icon} size={22} /> : i + 1}</span>
                    <span className="lesson-text">
                      <strong>{l.title}</strong>
                      {l.description && <span>{l.description}</span>}
                    </span>
                    {rec && <span className="lesson-acc">{Math.round(rec.bestAccuracy * 100)}%</span>}
                  </a>
                </li>
              );
            })}
          </ol>
        )}
        {hidden > 0 && (
          <p className="lesson-more">
            {hidden} more {hidden === 1 ? "lesson" : "lessons"} will appear as you finish each one.
          </p>
        )}
      </main>
    </>
  );
}
