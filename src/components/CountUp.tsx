import { useEffect, useState } from "react";

/** A number that counts up from 0 when it appears. Jumps straight to the end when motion is off. */
export default function CountUp({ to, ms = 900, delay = 0, suffix = "" }: { to: number; ms?: number; delay?: number; suffix?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const off = document.documentElement.dataset.motion === "off" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (off) return setV(to);
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]);
  return <>{v}{suffix}</>;
}
