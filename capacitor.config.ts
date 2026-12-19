import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.mahi902.concode",
  appName: "Concode",
  webDir: "dist",
  android: { allowMixedContent: false },
  backgroundColor: "#fff7ec",
  plugins: {
    // Small white flame shown in the status bar for practice reminders.
    LocalNotifications: { smallIcon: "ic_stat_concode", iconColor: "#ff6b2c" },
  },
};

export default config;
