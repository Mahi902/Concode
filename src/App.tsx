import { useRoute } from "./router";
import Home from "./pages/Home";
import CoursePage from "./pages/CoursePage";
import LessonPage from "./pages/LessonPage";
import SettingsPage from "./pages/SettingsPage";
import MascotGallery from "./pages/MascotGallery";

export default function App() {
  const [a, b, c, d] = useRoute();
  if (a === "course" && b && c === "lesson" && d) return <LessonPage courseId={b} lessonId={d} />;
  if (a === "course" && b) return <CoursePage courseId={b} />;
  if (a === "settings") return <SettingsPage />;
  if (a === "mascot") return <MascotGallery />;
  return <Home />;
}
