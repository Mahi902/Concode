import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/baloo-2/600.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource/nunito/500.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/900.css";
import "@fontsource/jetbrains-mono/500.css";
import "./styles.css";
import "./engine/settings";
import App from "./App";
import { Capacitor } from "@capacitor/core";
import { startReminderSync } from "./engine/reminders";

// Keep scheduled reminders in step with settings and streak (Android app only).
startReminderSync();

// In the Android app: the back button goes back a screen, and leaves the app from the home screen.
if (Capacitor.isNativePlatform()) {
  import("@capacitor/app").then(({ App: NativeApp }) => {
    NativeApp.addListener("backButton", () => {
      if (document.body.classList.contains("exam-open")) return; // the only way out is the Exit button
      const atHome = window.location.hash.replace(/^#\/?/, "") === "";
      if (atHome) NativeApp.exitApp();
      else window.history.back();
    });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
