import { useEffect, useMemo, useState } from "react";
import type { OrderStep } from "../../types";
import type { StepProps } from "./registry";

interface Tile { id: number; text: string }

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function OrderStepView({ step, status, setDraft }: StepProps<OrderStep>) {
  const tiles = useMemo<Tile[]>(
    () => shuffle([...step.tokens, ...(step.distractors ?? [])].map((text, id) => ({ id, text }))),
    [step],
  );
  const [chosen, setChosen] = useState<Tile[]>([]);
  const locked = status !== "answering";
  const bank = tiles.filter((t) => !chosen.some((c) => c.id === t.id));

  useEffect(() => {
    setDraft(
      chosen.length === 0
        ? null
        : () => chosen.length === step.tokens.length && chosen.every((t, i) => t.text === step.tokens[i]),
    );
  }, [chosen, step, setDraft]);

  return (
    <div className="step">
      <h2 className="step-title">{step.prompt}</h2>
      <div className={`order-line ${status === "correct" ? "right" : status === "wrong" ? "wrong" : ""}`}>
        {chosen.map((t) => (
          <button key={t.id} className="tile" disabled={locked} onClick={() => setChosen(chosen.filter((c) => c.id !== t.id))}>
            {t.text}
          </button>
        ))}
      </div>
      <div className="order-bank">
        {bank.map((t) => (
          <button key={t.id} className="tile" disabled={locked} onClick={() => setChosen([...chosen, t])}>
            {t.text}
          </button>
        ))}
      </div>
      {status === "wrong" && <p className="reveal">Answer: <code>{step.tokens.join(" ")}</code></p>}
    </div>
  );
}
