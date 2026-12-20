import type { ReactNode } from "react";
import { CourseIcon } from "./Icon";
import { PYTHON_BLUE, PYTHON_YELLOW } from "./logoPython";

const dots = (list: number[][], color: string) => list.map(([x, y, r], i) => <circle key={color + i} cx={x} cy={y} r={r} fill={color} />);

/** Built-in dotted logos. Put the name in course.json as "logo". To add one, add a row here. */
const DOTTED: Record<string, ReactNode> = {
  python: (
    <>
      {dots(PYTHON_BLUE, "#3776AB")}
      {dots(PYTHON_YELLOW, "#FFD43B")}
    </>
  ),
};

/**
 * The picture for a course. course.json "logo" can be a built-in dotted logo ("python"), or the path of an
 * image inside public/ ("logos/my-course.png"). With no logo, the course icon is shown on a coloured tile.
 */
export default function CourseLogo({ course, size = 64 }: { course: { icon: string; logo?: string }; size?: number }) {
  const logo = course.logo;
  if (logo && DOTTED[logo]) {
    return (
      <span className="course-logo" style={{ width: size, height: size }} aria-hidden="true">
        <svg viewBox="0 0 100 100" width={size} height={size}>{DOTTED[logo]}</svg>
      </span>
    );
  }
  if (logo && /[./]/.test(logo)) {
    const src = /^https?:/.test(logo) ? logo : `${import.meta.env.BASE_URL}${logo}`;
    return (
      <span className="course-logo" style={{ width: size, height: size }} aria-hidden="true">
        <img src={src} width={size} height={size} alt="" draggable={false} />
      </span>
    );
  }
  return (
    <span className="course-icon" style={{ width: size, height: size }} aria-hidden="true">
      <CourseIcon icon={course.icon} size={Math.round(size * 0.5)} />
    </span>
  );
}
