import { useEffect } from "react";
import type { InfoStep } from "../../types";
import type { StepProps } from "./registry";
import CodeBlock from "../CodeBlock";

export default function InfoStepView({ step, setDraft }: StepProps<InfoStep>) {
  useEffect(() => setDraft(() => true), [setDraft]);
  return (
    <div className="step">
      {step.title && <h2 className="step-title">{step.title}</h2>}
      <p className="step-body">{step.body}</p>
      <CodeBlock code={step.code} />
    </div>
  );
}
