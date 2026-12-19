import { href } from "../router";
import Icon from "./Icon";
import { unseenBadges, useProgress } from "../engine/progress";

const TABS = [
  { id: "home", label: "Learn", icon: "home", to: () => href() },
  { id: "playground", label: "Code", icon: "code", to: () => href("playground") },
  { id: "inventory", label: "Badges", icon: "bag", to: () => href("inventory") },
  { id: "settings", label: "Settings", icon: "gear", to: () => href("settings") },
];

/** The main buttons, kept under your thumb at the bottom of the screen. */
export default function TabBar({ active }: { active: string }) {
  const p = useProgress();
  const newBadges = unseenBadges(p).length;
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((t) => (
        <a key={t.id} className={`tab${active === t.id ? " on" : ""}`} href={t.to()} aria-current={active === t.id ? "page" : undefined}>
          <span className="tab-icon">
            <Icon name={t.id === "playground" && !p.playground ? "lock" : t.icon} size={26} />
            {t.id === "inventory" && newBadges > 0 && <span className="dot" aria-label={`${newBadges} new`} />}
          </span>
          <span className="tab-label">{t.label}</span>
        </a>
      ))}
    </nav>
  );
}
