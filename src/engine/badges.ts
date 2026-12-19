/**
 * Badge catalogue. Add a row to BADGES and it shows up in the inventory and is
 * awarded automatically. No emoji: `icon` is a built-in icon name from components/Icon.tsx.
 */
export type Tier = "bronze" | "silver" | "gold" | "diamond";
export type BadgeGroup = "xp" | "streak" | "lessons";

/** Everything a badge can be measured against. */
export interface Stats {
  xp: number;
  longestStreak: number;
  lessons: number; // lessons finished at least once
  perfect: number; // lessons finished with every answer right
}

export interface BadgeDef {
  id: string;
  name: string;
  how: string; // what you did to earn it
  tier: Tier;
  icon: string;
  group: BadgeGroup;
  target: number;
  value: (s: Stats) => number;
}

const xp = (target: number, name: string, tier: Tier): BadgeDef => ({
  id: `xp-${target}`, name, how: `Earn ${target.toLocaleString()} XP`, tier, icon: "bolt", group: "xp", target, value: (s) => s.xp,
});
const streak = (target: number, name: string, tier: Tier): BadgeDef => ({
  id: `streak-${target}`, name, how: `Reach a ${target}-day streak`, tier, icon: "flame", group: "streak", target, value: (s) => s.longestStreak,
});

export const BADGES: BadgeDef[] = [
  xp(50, "Spark", "bronze"),
  xp(150, "Charged Up", "bronze"),
  xp(400, "Power Pack", "silver"),
  xp(800, "High Voltage", "silver"),
  xp(1500, "Lightning", "gold"),
  xp(3000, "Code Reactor", "diamond"),

  streak(3, "Warming Up", "bronze"),
  streak(7, "Week Warrior", "silver"),
  streak(14, "Fortnight Flame", "silver"),
  streak(30, "Monthly Master", "gold"),
  streak(60, "Unstoppable", "gold"),
  streak(100, "Century Club", "diamond"),

  { id: "lessons-1", name: "First Steps", how: "Finish your first lesson", tier: "bronze", icon: "rocket", group: "lessons", target: 1, value: (s) => s.lessons },
  { id: "lessons-10", name: "Bookworm", how: "Finish 10 lessons", tier: "silver", icon: "book", group: "lessons", target: 10, value: (s) => s.lessons },
  { id: "lessons-25", name: "Course Climber", how: "Finish 25 lessons", tier: "gold", icon: "trophy", group: "lessons", target: 25, value: (s) => s.lessons },
  { id: "perfect-1", name: "Flawless", how: "Finish a lesson with every answer right", tier: "bronze", icon: "star", group: "lessons", target: 1, value: (s) => s.perfect },
  { id: "perfect-10", name: "Sharpshooter", how: "Get 10 lessons completely right", tier: "silver", icon: "star", group: "lessons", target: 10, value: (s) => s.perfect },
];

export const GROUP_TITLES: Record<BadgeGroup, string> = {
  xp: "XP badges",
  streak: "Streak badges",
  lessons: "Learning badges",
};

export const badgeById = (id: string) => BADGES.find((b) => b.id === id);

/** Ids of every badge the stats have earned. */
export const earnedIds = (s: Stats): string[] => BADGES.filter((b) => b.value(s) >= b.target).map((b) => b.id);

/** Levels: level L starts at 25 * L * (L - 1) XP, so 50, 150, 300, 500, 750 ... */
export function levelInfo(totalXp: number) {
  let level = 1;
  while (totalXp >= 25 * (level + 1) * level) level++;
  const start = 25 * level * (level - 1);
  const end = 25 * (level + 1) * level;
  return { level, into: totalXp - start, need: end - start, pct: (totalXp - start) / (end - start) };
}
