import Icon from "./Icon";

/** Circular progress toward the daily XP goal. The ring animates when the value changes. */
export default function GoalRing({ value, goal, size = 92 }: { value: number; goal: number; size?: number }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, goal ? value / goal : 0);
  const met = value >= goal;
  return (
    <div className={`goal-ring ${met ? "met" : ""}`} style={{ width: size, height: size }} role="img" aria-label={`${value} of ${goal} XP today`}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <circle cx="50" cy="50" r={r} className="ring-bg" />
        <circle cx="50" cy="50" r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 50 50)" />
      </svg>
      <span className="ring-center">{met ? <Icon name="check" size={size * 0.38} /> : <Icon name="bolt" size={size * 0.34} />}</span>
    </div>
  );
}
