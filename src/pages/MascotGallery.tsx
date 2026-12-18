import { useState } from "react";
import { EMOTIONS, EMOTION_INFO } from "../mascot/emotions";
import Conny from "../mascot/Conny";
import TopBar from "../components/TopBar";
import { href } from "../router";

/** Dev/art-review page at #/mascot: every emotion, placeholders for the missing art. */
export default function MascotGallery() {
  const [still, setStill] = useState(false);
  return (
    <>
      <TopBar back={{ to: href(), label: "Home" }} />
      <main className="page">
        <h1 className="h1">Conny's emotions</h1>
        <label className="muted"><input type="checkbox" checked={still} onChange={(e) => setStill(e.target.checked)} /> Pause animation</label>
        <div className="gallery">
          {EMOTIONS.map((e) => (
            <figure key={e} className="gallery-item">
              <Conny emotion={e} size={110} still={still} />
              <figcaption>
                <strong>{EMOTION_INFO[e].label}</strong>
                <span>{EMOTION_INFO[e].brief}</span>
                <code>conny-{e}.svg</code>
              </figcaption>
            </figure>
          ))}
        </div>
      </main>
    </>
  );
}
