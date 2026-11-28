import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Check,
  FlaskConical,
  Heart,
  Loader2,
  LogOut,
  Package,
  Pencil,
  Search,
  Tags,
  Users,
  Wallet,
} from "lucide-react";
import { api, hasToken, saveToken, clearToken, formatPrice } from "../lib/api";
import type { AdminDashboard, DrugSummary } from "../lib/types";

export function Admin() {
  const [authed, setAuthed] = useState(hasToken());
  return authed ? <AdminPanel onLogout={() => setAuthed(false)} /> : <LoginForm onDone={() => setAuthed(true)} />;
}

function LoginForm({ onDone }: { onDone: () => void }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api.login(username, password);
      saveToken(res.access_token);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تسجيل الدخول");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Link to="/settings" className="back-btn" style={{ marginBottom: 8, display: "inline-flex" }}>
        <ArrowRight size={16} />
        رجوع
      </Link>

      <section className="hero" style={{ padding: "22px 20px" }}>
        <h1 style={{ fontSize: 20 }}>لوحة إدارة APH</h1>
        <p>سجّل الدخول لإدارة الأدوية والأسعار ومتابعة مؤشرات الكتالوج.</p>
      </section>

      <form className="card stack" onSubmit={(e) => void submit(e)} style={{ marginTop: 16 }}>
        <div className="field">
          <label htmlFor="u">اسم المستخدم</label>
          <input id="u" className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        </div>
        <div className="field">
          <label htmlFor="p">كلمة المرور</label>
          <input
            id="p"
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="••••••••"
          />
        </div>

        {error && <div className="alert error">{error}</div>}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? <Loader2 size={17} className="spin" /> : <Check size={17} />}
          دخول
        </button>

        <p className="small muted" style={{ textAlign: "center" }}>
          حساب العرض التجريبي: <b style={{ direction: "ltr" }}>admin / aph-admin-demo</b>
        </p>
      </form>
    </>
  );
}

function AdminPanel({ onLogout }: { onLogout: () => void }) {
  const [dash, setDash] = useState<AdminDashboard | null>(null);
  const [drugs, setDrugs] = useState<DrugSummary[]>([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [priceInput, setPriceInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (q?: string) => {
    setError("");
    try {
      const [d, list] = await Promise.all([api.dashboard(), api.adminDrugs(q)]);
      setDash(d);
      setDrugs(list.items);
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status === 401) {
        clearToken();
        onLogout();
      } else {
        setError("تعذر تحميل البيانات — تحقق من الاتصال.");
      }
    }
  }, [onLogout]);

  useEffect(() => {
    void load();
  }, [load]);

  async function savePrice(slug: string) {
    const value = Number(priceInput);
    if (!Number.isFinite(value) || value < 0) {
      setError("أدخل سعراً صحيحاً");
      return;
    }
    setBusy(true);
    try {
      await api.patchDrug(slug, { price_yer: Math.round(value) });
      setEditing(null);
      await load(query);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تحديث السعر");
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    clearToken();
    onLogout();
  }

  return (
    <>
      <div className="detail-top">
        <Link to="/settings" className="back-btn">
          <ArrowRight size={16} />
          رجوع
        </Link>
        <button className="btn btn-ghost" onClick={logout} style={{ padding: "8px 14px" }}>
          <LogOut size={15} />
          خروج
        </button>
      </div>

      <section className="profile-hero" style={{ padding: "20px" }}>
        <div className="row between">
          <div>
            <h2 style={{ fontSize: 17 }}>لوحة الإدارة</h2>
            <p>نظرة عامة على الكتالوج</p>
          </div>
          <BarChart3 size={26} style={{ opacity: 0.7 }} />
        </div>
        <div className="grid-3" style={{ marginTop: 14 }}>
          <div className="stat-box" style={{ background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.15)" }}>
            <b style={{ color: "#fff" }}>{dash?.drugs ?? "—"}</b>
            <span style={{ color: "rgba(255,255,255,.7)" }}>دواء</span>
          </div>
          <div className="stat-box" style={{ background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.15)" }}>
            <b style={{ color: "#fff" }}>{dash?.favorites ?? "—"}</b>
            <span style={{ color: "rgba(255,255,255,.7)" }}>مفضلة</span>
          </div>
          <div className="stat-box" style={{ background: "rgba(255,255,255,.1)", borderColor: "rgba(255,255,255,.15)" }}>
            <b style={{ color: "#fff" }}>{dash?.price_avg ? Math.round(dash.price_avg).toLocaleString("ar-YE") : "—"}</b>
            <span style={{ color: "rgba(255,255,255,.7)" }}>متوسط السعر</span>
          </div>
        </div>
      </section>

      <div className="grid-3" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
        <div className="stat-box">
          <Wallet size={16} className="muted" style={{ margin: "0 auto 4px" }} />
          <b style={{ fontSize: 15 }}>{dash ? formatPrice(dash.price_min) : "—"}</b>
          <span>أقل سعر</span>
        </div>
        <div className="stat-box">
          <Wallet size={16} className="muted" style={{ margin: "0 auto 4px" }} />
          <b style={{ fontSize: 15 }}>{dash ? formatPrice(dash.price_max) : "—"}</b>
          <span>أعلى سعر</span>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <span className="ic">
            <Tags size={17} />
          </span>
          <h3>التوزيع حسب التصنيف</h3>
        </div>
        <div className="stack" style={{ gap: 8 }}>
          {dash?.per_class.map((row) => (
            <div key={row.name} className="row between" style={{ fontSize: 12.5 }}>
              <span className="muted">{row.name}</span>
              <div className="row" style={{ gap: 8 }}>
                <div
                  style={{
                    width: 92,
                    height: 6,
                    borderRadius: 999,
                    background: "var(--surface-2)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, (row.count / Math.max(1, dash.drugs)) * 100)}%`,
                      height: "100%",
                      background: "var(--teal)",
                      borderRadius: 999,
                    }}
                  />
                </div>
                <b style={{ width: 14, textAlign: "center" }}>{row.count}</b>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="section-title">
        <h2>الأدوية والأسعار</h2>
        <span className="small muted">{drugs.length} دواء</span>
      </div>

      <div className="search-field">
        <span className="lead">
          <Search size={17} />
        </span>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            void load(e.target.value);
          }}
          placeholder="بحث في الكتالوج…"
          aria-label="بحث في الكتالوج"
        />
      </div>

      {error && (
        <div className="alert error mt-2">
          <FlaskConical size={16} />
          {error}
        </div>
      )}

      <div className="list-card mt-4">
        {drugs.map((drug) => (
          <div key={drug.slug} className="list-row" style={{ alignItems: "flex-start" }}>
            <span className="ic">
              <Package size={17} />
            </span>
            <span className="tx">
              <b>{drug.brand_name_ar}</b>
              <span>
                {drug.class_name_ar} · {drug.strength}
              </span>
              {editing === drug.slug ? (
                <div className="row mt-2" style={{ gap: 6 }}>
                  <input
                    className="input"
                    style={{ padding: "7px 10px", fontSize: 13 }}
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    inputMode="numeric"
                    aria-label={`سعر ${drug.brand_name_ar}`}
                  />
                  <button
                    className="btn btn-primary"
                    style={{ padding: "7px 14px" }}
                    disabled={busy}
                    onClick={() => void savePrice(drug.slug)}
                  >
                    {busy ? <Loader2 size={14} className="spin" /> : "حفظ"}
                  </button>
                </div>
              ) : (
                <span style={{ color: "var(--blue)", fontWeight: 600 }}>{formatPrice(drug.price_yer)}</span>
              )}
            </span>
            <button
              className="icon-btn"
              aria-label={`تعديل ${drug.brand_name_ar}`}
              onClick={() => {
                setEditing(drug.slug);
                setPriceInput(String(drug.price_yer ?? ""));
              }}
            >
              <Pencil size={15} />
            </button>
          </div>
        ))}
      </div>

      <div className="disclaimer">
        <Users size={18} />
        <span>
          هذه لوحة إدارة تجريبية محمية برمز JWT. في الإنتاج تُستبدل بموفّر الهوية (Supabase Auth) مع صلاحيات
          administrator — راجع docs/SECURITY.md.
        </span>
      </div>

      <div className="row" style={{ justifyContent: "center", marginTop: 12, gap: 6 }}>
        <Heart size={14} className="muted" />
        <span className="small muted">APH Admin — الإصدار 1.0.0</span>
      </div>
    </>
  );
}
