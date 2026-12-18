import type { Emotion } from "./emotions";

/** Short things Conny says per emotion. Add or edit lines freely; one is picked at random. */
export const LINES: Record<Emotion, string[]> = {
  idle: ["Ready when you are!"],
  happy: ["Nice one!", "Correct!", "You got it!"],
  excited: ["You're on fire!", "Keep it going!"],
  proud: ["Look at you go!", "So proud of you!"],
  celebrate: ["Lesson complete!", "Flawless!"],
  thinking: ["Take your time."],
  curious: ["Read this one carefully."],
  surprised: ["Whoa!"],
  determined: ["You can do this."],
  wink: ["Just between us."],
  love: ["You're amazing!"],
  oops: ["Oops, not quite.", "Close one."],
  sad: ["It's okay, keep trying."],
  worried: ["Hang in there."],
  sleepy: ["Come back and play with me."],
};

export const lineFor = (emotion: Emotion, seed = 0): string => {
  const options = LINES[emotion];
  return options[seed % options.length];
};
