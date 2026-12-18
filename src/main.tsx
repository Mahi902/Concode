import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { courses } from "./content/loader";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <p>Concode: {courses.length} course(s) loaded.</p>
  </StrictMode>,
);
