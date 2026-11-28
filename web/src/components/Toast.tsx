import { CheckCircle2, AlertTriangle } from "lucide-react";
import { useApp } from "../lib/app-context";

export function ToastLayer() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        bottom: "calc(var(--nav-h) + 18px)",
        right: "50%",
        transform: "translateX(50%)",
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "11px 18px",
        borderRadius: 999,
        background: toast.tone === "error" ? "var(--red)" : "var(--navy)",
        color: "#fff",
        fontSize: 13,
        fontWeight: 600,
        boxShadow: "var(--shadow-lg)",
        animation: "fade-in .25s ease",
        maxWidth: "90vw",
        whiteSpace: "nowrap",
      }}
    >
      {toast.tone === "error" ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
      {toast.message}
    </div>
  );
}
