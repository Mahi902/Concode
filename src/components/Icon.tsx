import type { ReactNode } from "react";

/** Built-in icon set (inline SVG, no emoji). Use these names in course.json / lesson "icon". */
const PATHS: Record<string, ReactNode> = {
  flame: <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />,
  bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6z" />,
  check: <path d="M4 12.5 9.5 18 20 6.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />,
  close: <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />,
  back: <path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />,
  star: <path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.5 5.8 21l1.4-7L2 9.3l7-.8z" />,
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />,
  puzzle: <path d="M10 3a2 2 0 0 1 4 0v2h4v4h-2a2 2 0 0 0 0 4h2v4h-4v-2a2 2 0 0 0-4 0v2H6v-4h2a2 2 0 0 0 0-4H6V5h4z" />,
  flask: <path d="M9 2h6v2h-1v5l5 9a2.5 2.5 0 0 1-2.2 3.5H7.2A2.5 2.5 0 0 1 5 18l5-9V4H9z" />,
  book: <path d="M4 4h7a2 2 0 0 1 1 .3A2 2 0 0 1 13 4h7v15h-7a1.5 1.5 0 0 0-1 1 1.5 1.5 0 0 0-1-1H4z" />,
  rocket: <path d="M12 2c4 2 6 6 6 10l-2 3H8l-2-3c0-4 2-8 6-10zm-4 15 1 5 3-2 3 2 1-5z" />,
  trophy: <path d="M7 3h10v5a5 5 0 0 1-10 0zM3 4h4v3a3 3 0 0 1-3-1zm14 0h4v2a3 3 0 0 1-4 1zM10 13h4v4h3v3H7v-3h3z" />,
  lock: <path d="M7 10V7a5 5 0 0 1 10 0v3h1.5A1.5 1.5 0 0 1 20 11.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 20.500v-9A1.500 1.500 0 0 1 5.500 10zm3 0h4V7a2 2 0 0 0-4 0z" />,
  gear: <path d="M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.500 2.200.8 1.900L22 10.300v3.400l-2.600.5-.8 1.900 1.500 2.200-2.400 2.400-2.200-1.500-1.900.8-.5 2.600h-3.400l-.5-2.600-1.900-.8-2.200 1.500-2.400-2.400 1.500-2.200-.8-1.900L2 13.700v-3.400l2.600-.5.8-1.900L3.900 5.700l2.400-2.400 2.200 1.500 1.900-.8zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z" fill-rule="evenodd" />,
  globe: <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2c1.5 2 2.5 4.5 2.7 7H9.3C9.500 8.500 10.500 6 12 4zm-7.800 9h3.100c.2 2 .8 3.800 1.700 5.300A8 8 0 0 1 4.200 13zm15.600 0a8 8 0 0 1-4.800 5.300c.9-1.500 1.500-3.300 1.700-5.300z" />,
  bag: <path fillRule="evenodd" d="M9 2.500h6a1 1 0 0 1 1 1V5h.5A2.500 2.500 0 0 1 19 7.500v11a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-11A2.500 2.500 0 0 1 7.500 5H8V3.500a1 1 0 0 1 1-1zm1 2.500h4v-.5h-4zm-2 9v2.500h8V14z" />,
  bell: <path d="M12 2.500a1.500 1.500 0 0 1 1.500 1.500v.6A6.500 6.500 0 0 1 18.500 11v4l2 3h-17l2-3v-4a6.500 6.500 0 0 1 5-6.400V4A1.500 1.500 0 0 1 12 2.500zM9.500 20h5a2.500 2.500 0 0 1-5 0z" />,
  target: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.600" /><circle cx="12" cy="12" r="4.500" /></>,
  shield: <path d="M12 2 20 5v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5z" />,
  medal: <><path d="M6.500 2h4l1.500 6h-4zM13.500 2h4L16 8h-4z" /><circle cx="12" cy="15" r="6.500" /></>,
  crown: <path d="m3 7 4.500 4L12 4l4.500 7L21 7l-2 12H5z" />,
  gem: <path d="M6.500 3h11L22 9.200 12 21.500 2 9.200z" />,
  home: <path d="M12 2.5 2.5 11H5v9.500a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V11h2.500z" />,
  sparkle: <path d="m12 2 2.200 6.800L21 11l-6.800 2.200L12 20l-2.200-6.800L3 11l6.800-2.200z" />,
};

export const ICON_NAMES = Object.keys(PATHS);

export default function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const p = PATHS[name];
  if (!p) return null;
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {p}
    </svg>
  );
}

/** Course/lesson icon: a built-in icon name, or up to 2 letters as plain text. */
export function CourseIcon({ icon, size = 30 }: { icon: string; size?: number }) {
  if (PATHS[icon]) return <Icon name={icon} size={size} />;
  return <span className="icon-text">{Array.from(icon).slice(0, 2).join("")}</span>;
}
