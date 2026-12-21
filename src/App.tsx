import { useRoute } from "./router";
import Home from "./pages/Home";
import CoursePage from "./pages/CoursePage";
import LessonPage from "./pages/LessonPage";
import SettingsPage from "./pages/SettingsPage";
import MascotGallery from "./pages/MascotGallery";
import Inventory from "./pages/Inventory";
import PlaygroundList from "./pages/PlaygroundList";
import PlaygroundPicker from "./pages/PlaygroundPicker";
import { playgroundById } from "./engine/playgrounds";
import PlaygroundEditor from "./pages/PlaygroundEditor";
import Intro from "./pages/Intro";
import SharedProject from "./pages/SharedProject";
import PlaygroundLocked from "./pages/PlaygroundLocked";
import { useProgress } from "./engine/progress";
import Celebrations from "./components/Celebrations";
import TabBar from "./components/TabBar";
import DialogHost from "./components/DialogHost";
import { useSettings } from "./engine/settings";
import { useEffect } from "react";

function Routes() {
  const [a, b, c, d] = useRoute();
  const unlocked = useProgress().playground;
  if (a === "course" && b && c === "lesson" && d) return <LessonPage courseId={b} lessonId={d} />;
  if (a === "course" && b) return <CoursePage courseId={b} />;
  if (a === "settings") return <SettingsPage />;
  if (a === "inventory") return <Inventory />;
  if (a === "playground") {
    if (!unlocked) return <PlaygroundLocked />;
    if (!b) return <PlaygroundPicker />;
    if (b === "shared" && c) return <SharedProject data={c} />;
    if (playgroundById(b)) return c ? <PlaygroundEditor key={c} id={c} /> : <PlaygroundList lang={b} />;
    return <PlaygroundEditor key={b} id={b} />; // links made before there were several playgrounds
  }
  if (a === "mascot") return <MascotGallery />;
  return <Home />;
}

export default function App() {
  const route = useRoute();
  const { introDone } = useSettings();
  const [a, b, c] = route;
  const unlockedPg = useProgress().playground;
  // Lessons and the code editor use the whole screen; every other page gets the tab bar.
  const full = (a === "course" && !!b && c === "lesson") || (a === "playground" && unlockedPg && !!b && (!!c || !playgroundById(b)));
  const tabs = introDone && !full;
  useEffect(() => {
    document.body.classList.toggle("has-tabs", tabs);
    return () => document.body.classList.remove("has-tabs");
  }, [tabs]);
  // The page scrolls inside .app-scroll, so the rubbery pull moves only the content, never the tab bar.
  return (
    <div className="app-shell">
      <div className="app-scroll">
        {introDone ? (
          <div key={route.join("/")} className="route">
            <Routes />
          </div>
        ) : (
          <Intro />
        )}
      </div>
      {tabs && <TabBar active={a === "playground" || a === "inventory" || a === "settings" ? a : "home"} />}
      <Celebrations />
      <DialogHost />
    </div>
  );
}
