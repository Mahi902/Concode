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
import Celebrations from "./components/Celebrations";
import { useSettings } from "./engine/settings";

function Routes() {
  const [a, b, c, d] = useRoute();
  if (a === "course" && b && c === "lesson" && d) return <LessonPage courseId={b} lessonId={d} />;
  if (a === "course" && b) return <CoursePage courseId={b} />;
  if (a === "settings") return <SettingsPage />;
  if (a === "inventory") return <Inventory />;
  if (a === "playground") {
    if (!b) return <PlaygroundPicker />;
    if (playgroundById(b)) return c ? <PlaygroundEditor key={c} id={c} /> : <PlaygroundList lang={b} />;
    return <PlaygroundEditor key={b} id={b} />; // links made before there were several playgrounds
  }
  if (a === "mascot") return <MascotGallery />;
  return <Home />;
}

export default function App() {
  const route = useRoute();
  const { introDone } = useSettings();
  // First launch: show the welcome tour before anything else.
  if (!introDone) return <Intro />;
  return (
    <>
      <div key={route.join("/")} className="route">
        <Routes />
      </div>
      <Celebrations />
    </>
  );
}
