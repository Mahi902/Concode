import { useEffect, useState } from "react";
import type { FillStep } from "../../types";
import type { StepProps } from "./registry";
import CodeBlock from "../CodeBlock";

const norm = (s: string, keepCase?: boolean) => {
  const t = s.trim().replace(/\s+/g, " ");
  return keepCase ? t : t.toLowerCase();
};

export default function FillStepView({ step, status, setDraft }: StepProps<FillStep>) {
  const [value, setValue] = useState("");
  const locked = status !== "answering";

  useEffect(() => {
    setDraft(
      value.trim() === ""
        ? null
        : () => step.answers.some((a) => norm(a, step.caseSensitive) === norm(value, step.caseSensitive)),
    );
  }, [value, step, setDraft]);

  return (
    <div className="step">
      <h2 className="step-title">{step.prompt}</h2>
      <CodeBlock code={step.code} />
      <input
        className={`fill-input ${status === "correct" ? "right" : status === "wrong" ? "wrong" : ""}`}
        value={value}
        disabled={locked}
        autoFocus
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder="Type your answer"
        onChange={(e) => setValue(e.target.value)}
      />
      {status === "wrong" && <p className="reveal">Answer: <code>{step.answers[0]}</code></p>}
    </div>
  );
}
