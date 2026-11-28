import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./styles/global.css";
import App from "./App";

// Skip the service worker inside the Android WebView shell: pages are served
// from file:///android_asset and are already available offline.
const inAndroidShell =
  import.meta.env.VITE_TARGET === "android" ||
  /; wv\)/.test(navigator.userAgent) ||
  "__APH_ANDROID__" in window;

if (import.meta.env.PROD && !inAndroidShell && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
