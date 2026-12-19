/**
 * The playgrounds you can choose from. To add a language later, add a row here, give it templates in
 * engine/playground.ts, and a runner. Everything else (picker, lists, limit) already works per language.
 */
export interface PlaygroundInfo {
  id: string;
  name: string;
  blurb: string;
  icon: string;
  color: string;
}

export const PLAYGROUNDS: PlaygroundInfo[] = [
  { id: "python", name: "Python", blurb: "Write and run Python. Works offline.", icon: "code", color: "var(--grape)" },
];

export const playgroundById = (id: string) => PLAYGROUNDS.find((p) => p.id === id);
