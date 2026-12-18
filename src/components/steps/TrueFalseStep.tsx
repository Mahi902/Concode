import { useEffect, useState } from "react";
import type { TrueFalseStep } from "../../types";
import type { StepProps } from "./registry";
import CodeBlock from "../CodeBlock";

export default function TrueFalseStepView({ step, status, setDraft }: StepProps<TrueFalseStep>) {
  const [picked, setPicked] = useState<boolean | null>(null);
  const locked = status !== "answering";

  useEffect(() => {
    setDraft(picked === null ? null : () => picked === step.answer);
  }, [picked, step, setDraft]);

  return (
    <div className="step">
      <h2 className="step-title">{step.prompt}</h2>
      <CodeBlock code={step.code} />
      <div className="choices two">
        {[true, false].map((v) => {
          const cls = ["choice", "center"];
          if (picked === v) cls.push("picked");
          if (locked && v === step.answer) cls.push("right");
          if (locked && picked === v && v !== step.answer) cls.push("wrong");
          return (
            <button key={String(v)} className={cls.join(" ")} disabled={locked} onClick={() => setPicked(v)}>
              {v ? "True" : "False"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
