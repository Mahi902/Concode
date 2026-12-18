import { useEffect, useState } from "react";
import { EMOTION_INFO, type Emotion } from "./emotions";

/** Image formats tried in order for /public/mascot/conny-<emotion>.<ext>. */
const EXTENSIONS = ["svg", "png", "webp"];

export const mascotSrc = (emotion: Emotion, ext: string) =>
  `${import.meta.env.BASE_URL}mascot/conny-${emotion}.${ext}`;

interface Props {
  emotion?: Emotion;
  size?: number;
  /** Turn off the emotion's animation. */
  still?: boolean;
}

/**
 * Shows Conny's image for an emotion. If no art exists yet, shows a labelled
 * placeholder so the rest of the app can be built and tested.
 */
export default function Conny({ emotion = "idle", size = 120, still }: Props) {
  const [extIndex, setExtIndex] = useState(0);
  useEffect(() => setExtIndex(0), [emotion]);

  const info = EMOTION_INFO[emotion];
  const missing = extIndex >= EXTENSIONS.length;
  const motion = still ? "none" : info.motion;

  return (
    <div
      className={`conny conny--${motion}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Conny the fox looks ${info.label.toLowerCase()}`}
    >
      {missing ? (
        <div className="conny-placeholder" style={{ fontSize: Math.max(10, size / 8) }}>
          <span>🦊</span>
          <span>{info.label}</span>
        </div>
      ) : (
        <img
          key={emotion + extIndex}
          src={mascotSrc(emotion, EXTENSIONS[extIndex])}
          alt=""
          draggable={false}
          onError={() => setExtIndex((i) => i + 1)}
        />
      )}
    </div>
  );
}
