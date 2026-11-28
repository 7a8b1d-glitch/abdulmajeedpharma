/**
 * Bridge to the native Android shell (android/app/src/main/java).
 * In a browser these helpers degrade gracefully — the APK ships with the web
 * app under /download so visitors can install it from the site.
 */

declare global {
  interface Window {
    APHShell?: {
      appVersion: () => string;
      isOfflineBuild: () => boolean;
    };
  }
}

export function isNativeShell(): boolean {
  return typeof window !== "undefined" && Boolean(window.APHShell);
}

const APK_FILE = "APH-1.0.0.apk";

export function requestApkDownload(): void {
  // Already inside the installed app: nothing to install, offer to share it.
  if (isNativeShell()) {
    if (navigator.share) {
      void navigator
        .share({ title: "APH — دليل الأدوية", text: "حمّل تطبيق APH من الموقع" })
        .catch(() => undefined);
    }
    return;
  }
  const a = document.createElement("a");
  a.href = `/download/${APK_FILE}`;
  a.download = APK_FILE;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
