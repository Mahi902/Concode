import Icon from "./Icon";
import type { Tier } from "../engine/badges";

const TIERS: Record<Tier, [string, string, string]> = {
  // light, dark, rim
  bronze: ["#f2b27a", "#b8662a", "#8a4818"],
  silver: ["#f1f4fb", "#9aa6c2", "#6f7b98"],
  gold: ["#ffe27a", "#f0a000", "#b97300"],
  diamond: ["#a6f0ff", "#6a7bff", "#4a3fd0"],
  master: ["#ffe27a", "#d63bd0", "#5b1fa8"], // royal: gold into violet, the top tier
};

interface Props {
  icon: string;
  tier: Tier;
  size?: number;
  locked?: boolean;
  /** Plays the spin-in and shine. Used for new badges. */
  fresh?: boolean;
}

/** A medal with a tier colour and an icon in the middle. */
export default function BadgeArt({ icon, tier, size = 88, locked, fresh }: Props) {
  const [light, dark, rim] = TIERS[tier];
  const id = `bg-${tier}`;
  return (
    <div className={`badge-art ${locked ? "locked" : ""} ${fresh ? "fresh" : ""}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        </defs>
        <path d="M50 4 90 27v46L50 96 10 73V27z" fill={rim} />
        <path d="M50 10 85 30v40L50 90 15 70V30z" fill={`url(#${id})`} />
        <path d="M50 10 85 30v40L50 90" fill="none" stroke="rgba(0,0,0,.12)" strokeWidth="3" />
        <path d="M50 18 77 33.500" stroke="rgba(255,255,255,.55)" strokeWidth="5" strokeLinecap="round" fill="none" />
      </svg>
      <span className="badge-icon" style={{ color: locked ? "inherit" : "#fff" }}>
        <Icon name={icon} size={Math.round(size * 0.46)} />
      </span>
      {fresh && <span className="badge-shine" />}
    </div>
  );
}
