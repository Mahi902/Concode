/**
 * Conny's emotion list. This is the single source of truth.
 * Each emotion = one image file in /public/mascot/conny-<emotion>.(svg|png|webp)
 * To add an emotion: add it here, then drop the matching image in /public/mascot.
 */
export const EMOTIONS = [
  "idle",
  "happy",
  "excited",
  "proud",
  "celebrate",
  "thinking",
  "curious",
  "surprised",
  "determined",
  "wink",
  "love",
  "oops",
  "sad",
  "worried",
  "sleepy",
] as const;

export type Emotion = (typeof EMOTIONS)[number];

export type Motion = "none" | "bob" | "bounce" | "shake" | "sway";

export interface EmotionInfo {
  label: string;
  /** Brief for whoever draws the art, also shown in the gallery. */
  brief: string;
  /** CSS animation applied to the mascot while this emotion is showing. */
  motion: Motion;
}

export const EMOTION_INFO: Record<Emotion, EmotionInfo> = {
  idle: { label: "Idle", brief: "Calm, neutral, friendly default.", motion: "bob" },
  happy: { label: "Happy", brief: "Smiling after a right answer.", motion: "bounce" },
  excited: { label: "Excited", brief: "Big open smile, sparkles. Answer streak (3+).", motion: "bounce" },
  proud: { label: "Proud", brief: "Chest out, confident grin. Long streak or good lesson.", motion: "sway" },
  celebrate: { label: "Celebrate", brief: "Party! Lesson finished perfectly.", motion: "bounce" },
  thinking: { label: "Thinking", brief: "Paw on chin, looking up.", motion: "sway" },
  curious: { label: "Curious", brief: "Head tilted. Shown on teaching cards.", motion: "sway" },
  surprised: { label: "Surprised", brief: "Wide eyes, small open mouth.", motion: "bounce" },
  determined: { label: "Determined", brief: "Fists up, focused. 'Try again' energy.", motion: "none" },
  wink: { label: "Wink", brief: "Playful one-eye wink.", motion: "sway" },
  love: { label: "Love", brief: "Heart eyes. Milestones and favourites.", motion: "bounce" },
  oops: { label: "Oops", brief: "Sheepish grimace after a wrong answer.", motion: "shake" },
  sad: { label: "Sad", brief: "Droopy ears, teary. Two wrong in a row.", motion: "none" },
  worried: { label: "Worried", brief: "Sweat drop, nervous. Three wrong in a row.", motion: "shake" },
  sleepy: { label: "Sleepy", brief: "Zzz. You haven't played in a while.", motion: "bob" },
};
