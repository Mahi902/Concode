import { useEffect, useState } from "react";
import type { McqStep } from "../../types";
import type { StepProps } from "./registry";
import CodeBlock from "../CodeBlock";

export default function McqStepView({ step, status, setDraft }: StepProps<McqStep>) {
  const [picked, setPicked] = useState<number | null>(null);
  const locked = status !== "answering";

  useEffect(() => {
    setDraft(picked === null ? null : () => picked === step.answer);
  }, [picked, step, setDraft]);

  return (
    <div className="step">
      <h2 className="step-title">{step.prompt}</h2>
      <CodeBlock code={step.code} />
      <div className="choices">
        {step.options.map((opt, i) => {
          const cls = ["choice"];
          if (picked === i) cls.push("picked");
          if (locked && i === step.answer) cls.push("right");
          if (locked && picked === i && i !== step.answer) cls.push("wrong");
          return (
            <button key={i} className={cls.join(" ")} disabled={locked} onClick={() => setPicked(i)}>
              <span className="choice-key">{i + 1}</span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
