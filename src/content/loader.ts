import type { Course, CourseMeta, Lesson, LessonFile } from "../types";

/**
 * Auto-discovers content from /content/courses/<course>/...
 *   course.json            -> course metadata
 *   <anything-else>.json   -> one lesson per file, ordered by file name
 * Folders starting with "_" are templates; they only show up in dev.
 */
const courseFiles = import.meta.glob<CourseMeta>("../../content/courses/*/course.json", {
  eager: true,
  import: "default",
});
const lessonFiles = import.meta.glob<LessonFile>(
  ["../../content/courses/*/*.json", "!../../content/courses/*/course.json"],
  { eager: true, import: "default" },
);

const folderOf = (path: string) => path.split("/courses/")[1].split("/")[0];
const fileOf = (path: string) => path.split("/").pop()!.replace(/\.json$/, "");

function build(): Course[] {
  const courses: Course[] = [];
  for (const [path, meta] of Object.entries(courseFiles)) {
    const id = folderOf(path);
    if (id.startsWith("_") && !import.meta.env.DEV) continue;

    const lessons: Lesson[] = Object.entries(lessonFiles)
      .filter(([p]) => folderOf(p) === id)
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
      .map(([p, file]) => ({ ...file, id: fileOf(p) }));

    courses.push({ ...meta, id, lessons });
  }
  return courses.sort(
    (a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title),
  );
}

export const courses: Course[] = build();
export const getCourse = (id: string) => courses.find((c) => c.id === id);
export const getLesson = (courseId: string, lessonId: string) =>
  getCourse(courseId)?.lessons.find((l) => l.id === lessonId);
