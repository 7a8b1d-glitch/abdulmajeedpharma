import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronLeft, Sparkles, ShieldCheck, Stethoscope } from "lucide-react";
import { api } from "../lib/api";
import type { DrugClass, DrugSummary, Stats } from "../lib/types";
import { classIcon } from "../lib/icons";
import { DrugCard, DrugCardSkeleton } from "../components/DrugCard";
import { SearchField } from "../components/SearchField";

const QUICK_TAGS = ["صداع", "حساسية", "حموضة", "سكري", "ضغط", "عدوى", "فيتامين", "عين"];

export function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [classes, setClasses] = useState<DrugClass[]>([]);
  const [popular, setPopular] = useState<DrugSummary[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([api.stats(), api.classes(), api.drugs({ pageSize: 6 })])
      .then(([s, c, d]) => {
        if (!alive) return;
        setStats(s);
        setClasses(c);
        setPopular(d.items);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);

  const topClasses = useMemo(() => classes.slice(0, 10), [classes]);

  function submit(text?: string) {
    const q = (text ?? query).trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  return (
    <>
      <section className="hero">
        <h1>دليلك الدوائي الموثوق في اليمن</h1>
        <p>ابحث عن الدواء، اطّلع على الجرعات والتحذيرات والبدائل، واحفظ ما تحتاجه في المفضلة.</p>

        <div className="hero-search">
          <SearchField
            value={query}
            onChange={setQuery}
            onSubmit={() => submit()}
            placeholder="اسم الدواء أو المادة الفعالة…"
          />
        </div>

        <div className="hero-stats">
          <div>
            <b>{stats ? stats.drugs : "…"}</b>
            <span>دواء في الدليل</span>
          </div>
          <div>
            <b>{stats ? stats.classes : "…"}</b>
            <span>تصنيف دوائي</span>
          </div>
          <div>
            <b>{stats ? stats.manufacturers : "…"}</b>
            <span>شركة مصنّعة</span>
          </div>
        </div>
      </section>

      <div className="chip-row mt-4" role="list" aria-label="بحث سريع">
        {QUICK_TAGS.map((tag) => (
          <button key={tag} type="button" className="chip" role="listitem" onClick={() => submit(tag)}>
            {tag}
          </button>
        ))}
      </div>

      <div className="section-title">
        <h2>التصنيفات الدوائية</h2>
        <Link to="/categories" className="link">
          الكل
          <ChevronLeft size={15} />
        </Link>
      </div>

      <div className="cat-grid">
        {topClasses.length === 0 && !error
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="cat-card skeleton" style={{ height: 118 }} aria-hidden="true" />
            ))
          : topClasses.map((cls) => {
              const Icon = classIcon(cls.icon);
              return (
                <Link key={cls.code} to={`/search?class=${cls.code}`} className="cat-card">
                  <span className="cat-icon">
                    <Icon size={21} strokeWidth={1.9} />
                  </span>
                  <b>{cls.name_ar}</b>
                  <span>{cls.drug_count} دواء</span>
                </Link>
              );
            })}
      </div>

      <div className="section-title">
        <h2>أدوية شائعة</h2>
        <Link to="/search" className="link">
          عرض الكل
          <ArrowLeft size={15} />
        </Link>
      </div>

      {error && (
        <div className="alert error">
          <ShieldCheck size={18} /> تعذر الاتصال بالخادم. تأكد من تشغيل خدمات التطبيق ثم أعد المحاولة.
        </div>
      )}

      <div className="drug-list">
        {popular === null && !error
          ? Array.from({ length: 4 }).map((_, i) => <DrugCardSkeleton key={i} />)
          : popular?.map((drug) => <DrugCard key={drug.slug} drug={drug} />)}
      </div>

      <Link to="/assistant" className="card" style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 20 }}>
        <span
          className="detail-icon"
          style={{ width: 52, height: 52, borderRadius: 16, background: "var(--teal-soft)", color: "var(--teal)" }}
        >
          <Sparkles size={24} />
        </span>
        <span style={{ flex: 1 }}>
          <b style={{ fontSize: 14.5 }}>مساعد APH الذكي</b>
          <span className="small muted" style={{ display: "block" }}>
            اسأل عن الجرعة أو البدائل أو التفاعلات…
          </span>
        </span>
        <ChevronLeft size={20} className="muted" />
      </Link>

      <div className="disclaimer">
        <Stethoscope size={18} />
        <span>{stats?.disclaimer || "المعلومات لأغراض التثقيف الصحي فقط ولا تُغني عن استشارة الطبيب أو الصيدلي."}</span>
      </div>
    </>
  );
}
