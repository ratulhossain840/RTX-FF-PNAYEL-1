// capacitor.config.ts — wraps the RTX FF PNAYEL web app into a native Android APK (WebView)
import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.rtx.ffpnayel",
  appName: "RTX FF PNAYEL",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#030309",
  },
  plugins: {
    SplashScreen: {
      backgroundColor: "#030309",
      launchAutoHide: true,
    },
  },
};

export default config;
