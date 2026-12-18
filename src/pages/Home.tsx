import { courses } from "../content/loader";
import { href } from "../router";
import { lessonKey, liveStreak, useProgress } from "../engine/progress";
import { CourseIcon } from "../components/Icon";
import TopBar from "../components/TopBar";
import Conny from "../mascot/Conny";
import { lineFor } from "../mascot/lines";

export default function Home() {
  const p = useProgress();
  const streak = liveStreak(p);
  const emotion = streak > 0 ? "happy" : "sleepy";

  return (
    <>
      <TopBar />
      <main className="page">
        <section className="hero">
          <Conny emotion={emotion} size={132} />
          <div className="bubble">{streak > 0 ? `${streak}-day streak. ${lineFor("happy")}` : lineFor("sleepy")}</div>
        </section>

        <h1 className="h1">Courses</h1>
        {courses.length === 0 ? (
          <p className="empty">
            No courses yet. Add a folder in <code>content/courses/</code> with a <code>course.json</code> and it shows up here.
          </p>
        ) : (
          <div className="course-list">
            {courses.map((c) => {
              const done = c.lessons.filter((l) => p.completed[lessonKey(c.id, l.id)]).length;
              return (
                <a key={c.id} className="course" href={href("course", c.id)} style={{ ["--accent" as string]: c.color }}>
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
    </>
  );
}
