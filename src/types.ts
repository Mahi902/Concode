/**
 * Content schema. Every course/lesson JSON file in /content must match these types.
 * To add a new step type: add it here, add a component in components/steps,
 * and register it in components/steps/registry.tsx. See docs/ADDING_STEP_TYPES.md.
 */

export interface Course {
  id: string; // folder name, e.g. "python"
  title: string;
  description: string;
  icon: string; // built-in icon name (see src/components/Icon.tsx) or 1-2 letters. No emoji.
  color: string; // hex, used as the course accent
  logo?: string; // optional picture for the course: a built-in dotted logo name ("python") or an image path in public/ ("logos/mine.png"). Without it, icon is used.
  order?: number; // sort position on the home screen (lower first)
  lessons: Lesson[]; // filled in by the loader from the lesson files
}

export type CourseMeta = Omit<Course, "id" | "lessons">;

export interface Lesson {
  id: string; // file name without .json, e.g. "01-variables"
  title: string;
  description?: string;
  icon?: string;
  unit?: string; // optional: starts a new roadmap section with this banner title
  xp?: number; // XP for finishing (default 10 + 2 per correct answer)
  steps: Step[];
}

export type LessonFile = Omit<Lesson, "id">;

interface StepBase {
  /** Shown after answering, right or wrong. */
  explanation?: string;
}

/** A teaching card: no answer, just "Continue". */
export interface InfoStep {
  type: "info";
  title?: string;
  body: string;
  code?: string;
  explanation?: undefined;
}

export interface McqStep extends StepBase {
  type: "mcq";
  prompt: string;
  code?: string;
  options: string[];
  answer: number; // index into options
}

export interface TrueFalseStep extends StepBase {
  type: "truefalse";
  prompt: string;
  code?: string;
  answer: boolean;
}

export interface FillStep extends StepBase {
  type: "fill";
  prompt: string;
  code?: string; // use ___ to mark the blank
  answers: string[]; // any of these is correct
  caseSensitive?: boolean;
}

export interface OrderStep extends StepBase {
  type: "order";
  prompt: string;
  tokens: string[]; // in the CORRECT order
  distractors?: string[]; // extra wrong tokens shown in the bank
}

export type Step = InfoStep | McqStep | TrueFalseStep | FillStep | OrderStep;
export type StepType = Step["type"];

/** What a step component reports back to the lesson player. */
export interface StepResult {
  correct: boolean;
}
