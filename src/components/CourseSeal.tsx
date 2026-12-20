import BadgeArt from "./BadgeArt";
import Icon from "./Icon";
import { finalBadgeOf } from "../engine/badges";

/** Stamped on a finished course: the course's final badge, or a plain tick if it has none. */
export default function CourseSeal({ courseId, size = 46 }: { courseId: string; size?: number }) {
  const badge = finalBadgeOf(courseId);
  return (
    <span className="course-seal" title="Course finished" role="img" aria-label="Course finished">
      {badge ? (
        <BadgeArt icon={badge.icon} tier={badge.tier} size={size} />
      ) : (
        <span className="seal-tick" style={{ width: size, height: size }}><Icon name="check" size={Math.round(size * 0.55)} /></span>
      )}
      <span className="seal-check"><Icon name="check" size={Math.round(size * 0.3)} /></span>
    </span>
  );
}
