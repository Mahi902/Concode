import { useEffect, useState } from "react";

/**
 * Hash routing (#/course/python) so the site works on GitHub Pages
 * with no server rewrites.
 */
const read = () => window.location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);

export function useRoute(): string[] {
  const [parts, setParts] = useState(read);
  useEffect(() => {
    const on = () => {
      setParts(read());
      document.querySelector(".app-scroll")?.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return parts;
}

export const href = (...parts: string[]) => `#/${parts.join("/")}`;
export const go = (...parts: string[]) => {
  window.location.hash = href(...parts);
};
