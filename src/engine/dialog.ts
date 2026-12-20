import { useSyncExternalStore } from "react";
import type { Emotion } from "../mascot/emotions";

/** One pop-up with Conny. Every confirmation and every "you cannot do that yet" uses this. */
export interface DialogAction {
  label: string;
  kind?: "primary" | "danger" | "ghost";
  run?: () => void;
}
export interface DialogSpec {
  title: string;
  body: string;
  emotion?: Emotion;
  actions: DialogAction[];
}

let current: DialogSpec | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const openDialog = (spec: DialogSpec) => { current = spec; emit(); };
export const closeDialog = () => { current = null; emit(); };
export const useDialog = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => current);

/** A message with one button. */
export const notice = (title: string, body: string, emotion: Emotion = "curious", button = "Got it") =>
  openDialog({ title, body, emotion, actions: [{ label: button, kind: "primary" }] });

/** A question with Cancel and a confirm button. */
export const confirmDialog = (o: { title: string; body: string; confirmLabel: string; danger?: boolean; emotion?: Emotion; cancelLabel?: string; onConfirm: () => void }) =>
  openDialog({
    title: o.title,
    body: o.body,
    emotion: o.emotion ?? "curious",
    actions: [
      { label: o.cancelLabel ?? "Cancel", kind: "ghost" },
      { label: o.confirmLabel, kind: o.danger ? "danger" : "primary", run: o.onConfirm },
    ],
  });
