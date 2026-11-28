import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  Database,
  Info,
  ListTree,
  Loader2,
  Moon,
  Package,
  Smartphone,
  Download,
  Server,
  Stethoscope,
  Sun,
  Trash2,
  UserCog,
} from "lucide-react";
import { useApp } from "../lib/app-context";
import { isNativeShell, requestApkDownload } from "../lib/native";
import { api } from "../lib/api";
import type { Stats } from "../lib/types";

export function Settings() {
  const { theme, toggleTheme, notify } = useApp();
  const [stats, setStats] = useState<Stats | null>(null);
  const [healthy, setHealthy] = useState<boolean | null>(null);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    api
      .stats()
      .then((s) => {
        setStats(s);
        setHealthy(true);
      })
      .catch(() => setHealthy(false));
  }, []);

  async function clearLocal() {
    setClearing(true);
    try {
      await fetch("/health");
      Object.keys(localStorage)
        .filter((k) => k.startsWith("aph.") && k !== "aph.theme")
        .forEach((k) => localStorage.removeItem(k));
      notify("تم مسح البيانات المحلية");
    } finally {
      setClearing(false);
    }
  }

  return (
    <>
      <div className="section-title" style={{ marginTop: 2 }}>
        <h2>الإعدادات</h2>
      </div>

      <div className="list-card">
        <button type="button" className="list-row" onClick={toggleTheme}>
          <span className="ic">{theme === "dark" ? <Moon size={18} /> : <Sun size={18} />}</span>
          <span className="tx">
            <b>الوضع الليلي</b>
            <span>{theme === "dark" ? "مُفعّل" : "غير مُفعّل"}</span>
          </span>
          <span className={`switch${theme === "dark" ? " on" : ""}`} aria-hidden="true" />
        </button>
      </div>

      <div className="section-title">
        <h2>الدليل والبيانات</h2>
      </div>

      <div className="grid-3">
        <div className="stat-box">
          <b>{stats?.drugs ?? "—"}</b>
          <span>دواء</span>
        </div>
        <div className="stat-box">
          <b>{stats?.classes ?? "—"}</b>
          <span>تصنيف</span>
        </div>
        <div className="stat-box">
          <b>{stats?.rx_drugs ?? "—"}</b>
          <span>بوصفة طبية</span>
        </div>
      </div>

      <div className="list-card mt-4">
        <div className="list-row">
          <span className="ic">
            <Server size={18} />
          </span>
          <span className="tx">
            <b>حالة الخادم</b>
            <span>{healthy === null ? "جارٍ الفحص…" : healthy ? "متصل — API يعمل" : "غير متصل"}</span>
          </span>
          <span
            className="tag"
            style={{
              background: healthy ? "var(--green-soft)" : healthy === false ? "var(--red-soft)" : "var(--surface-2)",
              color: healthy ? "var(--green)" : healthy === false ? "var(--red)" : "var(--text-faint)",
            }}
          >
            {healthy === null ? "…" : healthy ? "سليم" : "خطأ"}
          </span>
        </div>

        <button type="button" className="list-row" onClick={requestApkDownload}>
          <span className="ic" style={{ background: "var(--teal-soft)", color: "var(--teal)" }}>
            <Smartphone size={18} />
          </span>
          <span className="tx">
            <b>تطبيق أندرويد (APK)</b>
            <span>
              {isNativeShell()
                ? "أنت تستخدم التطبيق الأصلي — يعمل دون إنترنت"
                : "نسخة 1.0.0 — 0.7 ميغابايت — تعمل دون إنترنت"}
            </span>
          </span>
          <Download size={17} className="muted" />
        </button>

        <a className="list-row" href="/download/APH-1.0.0.apk" download="APH-1.0.0.apk">
          <span className="ic">
            <Package size={18} />
          </span>
          <span className="tx">
            <b>تنزيل مباشر للملف</b>
            <span>APH-1.0.0.apk — موقّع وجاهز للتثبيت</span>
          </span>
          <ChevronLeft size={18} className="muted" />
        </a>

        <Link to="/admin" className="list-row">
          <span className="ic">
            <UserCog size={18} />
          </span>
          <span className="tx">
            <b>لوحة الإدارة</b>
            <span>إدارة الأدوية والأسعار والمؤشرات</span>
          </span>
          <ChevronLeft size={18} className="muted" />
        </Link>

        <button type="button" className="list-row" onClick={() => void clearLocal()} disabled={clearing}>
          <span className="ic">
            {clearing ? <Loader2 size={18} className="spin" /> : <Trash2 size={18} />}
          </span>
          <span className="tx">
            <b>مسح البيانات المحلية</b>
            <span>المفضلة وإعدادات الجهاز (قد تتطلب إعادة تحميل)</span>
          </span>
          <ChevronLeft size={18} className="muted" />
        </button>
      </div>

      <div className="section-title">
        <h2>عن التطبيق</h2>
      </div>

      <div className="list-card">
        <div className="list-row">
          <span className="ic">
            <Info size={18} />
          </span>
          <span className="tx">
            <b>APH — عبدالمجيد للصيدلة</b>
            <span>الإصدار 1.0.0 — دليل أدوية عربي للسوق اليمني</span>
          </span>
        </div>
        <div className="list-row">
          <span className="ic">
            <Database size={18} />
          </span>
          <span className="tx">
            <b>الملكية</b>
            <span>د. عبدالمجيد عبدالله المخاهدي</span>
          </span>
        </div>
        <div className="list-row">
          <span className="ic">
            <ListTree size={18} />
          </span>
          <span className="tx">
            <b>البيانات</b>
            <span>{stats?.manufacturers ?? "—"} شركة مصنّعة · أسعار تقريبية بالريال اليمني</span>
          </span>
        </div>
      </div>

      <div className="disclaimer">
        <Stethoscope size={18} />
        <span>{stats?.disclaimer || "المعلومات لأغراض التثقيف الصحي فقط."}</span>
      </div>
    </>
  );
}
