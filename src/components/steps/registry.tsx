import type { ComponentType } from "react";
import type { Step, StepType } from "../../types";
import InfoStepView from "./InfoStep";
import McqStepView from "./McqStep";
import TrueFalseStepView from "./TrueFalseStep";
import FillStepView from "./FillStep";
import OrderStepView from "./OrderStep";

/**
 * Contract every step component follows:
 *  - show the step and collect the learner's input
 *  - call setDraft(() => boolean) as soon as an answer can be checked (and setDraft(null) if it can't)
 *    The function returns whether the current answer is correct.
 *  - `status` tells you when to show right/wrong colours and lock input
 */
export interface StepProps<T extends Step = Step> {
  step: T;
  status: "answering" | "correct" | "wrong";
  setDraft: (check: (() => boolean) | null) => void;
}

type Registry = { [K in StepType]: ComponentType<StepProps<Extract<Step, { type: K }>>> };

export const stepRegistry: Registry = {
  info: InfoStepView,
  mcq: McqStepView,
  truefalse: TrueFalseStepView,
  fill: FillStepView,
  order: OrderStepView,
};

export function StepView(props: StepProps) {
  const Component = stepRegistry[props.step.type] as ComponentType<StepProps>;
  return <Component {...props} />;
}

export const isScored = (s: Step) => s.type !== "info";
