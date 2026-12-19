import { useRoute } from "./router";
import Home from "./pages/Home";
import CoursePage from "./pages/CoursePage";
import LessonPage from "./pages/LessonPage";
import SettingsPage from "./pages/SettingsPage";
import MascotGallery from "./pages/MascotGallery";
import Inventory from "./pages/Inventory";
import Intro from "./pages/Intro";
import Celebrations from "./components/Celebrations";
import { useSettings } from "./engine/settings";

function Routes() {
  const [a, b, c, d] = useRoute();
  if (a === "course" && b && c === "lesson" && d) return <LessonPage courseId={b} lessonId={d} />;
  if (a === "course" && b) return <CoursePage courseId={b} />;
  if (a === "settings") return <SettingsPage />;
  if (a === "inventory") return <Inventory />;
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
