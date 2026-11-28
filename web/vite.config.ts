import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * The Android shell loads the app from file:// inside a WebView, which refuses
 * ES modules and modulepreload. This plugin rewrites the emitted tags into a
 * classic script + stylesheet so the bundle runs there unchanged.
 */
function classicScriptForAndroid(): Plugin {
  return {
    name: "aph-classic-script",
    apply: "build",
    enforce: "post",
    transformIndexHtml(html) {
      return html
        .replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, '<script defer src="$1"></script>')
        .replace(/<link rel="modulepreload"[^>]*>/g, "");
    },
  };
}

export default defineConfig(({ mode }) => {
  const android = mode === "android";
  return {
    plugins: android ? [react(), classicScriptForAndroid()] : [react()],
    base: android ? "./" : "/",
    define: android ? { "import.meta.env.VITE_TARGET": JSON.stringify("android") } : {},
    build: android
      ? {
          outDir: "dist-android",
          emptyOutDir: true,
          sourcemap: false,
          target: "es2017",
          cssCodeSplit: false,
          modulePreload: false,
          rollupOptions: {
            output: {
              format: "iife",
              inlineDynamicImports: true,
              entryFileNames: "assets/app.js",
              assetFileNames: "assets/[name][extname]",
            },
          },
        }
      : {
          outDir: "../backend/webapp",
          emptyOutDir: true,
          sourcemap: false,
        },
    server: {
      host: "0.0.0.0",
      port: 5173,
      strictPort: false,
      allowedHosts: true,
      proxy: {
        "/api": { target: "http://127.0.0.1:8000", changeOrigin: true },
        "/health": { target: "http://127.0.0.1:8000", changeOrigin: true },
      },
    },
  };
});
