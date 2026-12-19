import { useEffect, useState } from "react";
import Icon from "./Icon";

/** Two taps to spend XP, so a stray tap never costs anything. */
export default function BuyButton({ cost, disabledText, onBuy }: { cost: number; disabledText?: string; onBuy: () => void }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    if (!ask) return;
    const t = setTimeout(() => setAsk(false), 5000);
    return () => clearTimeout(t);
  }, [ask]);

  if (disabledText) return <button className="btn buy" disabled>{disabledText}</button>;
  if (!ask)
    return (
      <button className="btn primary buy" onClick={() => setAsk(true)}>
        <Icon name="bolt" size={16} /> {cost} XP
      </button>
    );
  return (
    <span className="buy-confirm">
      <button className="btn buy" onClick={() => setAsk(false)}>Cancel</button>
      <button className="btn primary buy" onClick={() => (setAsk(false), onBuy())}>Spend {cost} XP</button>
    </span>
  );
}
